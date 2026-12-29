import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';
import { ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  Map,
  Marker
} from 'maplibre-gl';

import { Subscription } from 'rxjs';

import { NavigationService } from '../../../core/services/navigation.service';
import {
  GpsLocationService,
  GPSPosition
} from '../../../core/services/gps-location.service';
import { CampusMapRendererService } from '../../../core/services/campus-map-renderer.service';
import { ReroutingService } from '../../../core/services/rerouting.service';
import { NavigationFeedbackService } from '../../../core/services/navigation-feedback.service';
import { TurnByTurnService } from '../../../core/services/turn-by-turn.service';
import { NavigationInstructionState } from '../../../core/services/turn-by-turn.service';
import { RouteApiService } from '../../../core/services/route-api.service';

import { CAMPUS_NODES } from '../../../core/data/campus-nodes.data';
import { CAMPUS_LOCATIONS } from '../../../core/data/campus-locations.data';

import { CampusLocation } from '../../../core/models/campus-location.model';
import { RouteResponse } from '../../../core/models/route-response.model';

@Component({
  selector: 'app-campus-map',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './campus-map.html',
  styleUrl: './campus-map.scss'
})
export class CampusMapComponent implements AfterViewInit, OnDestroy {

  private map!: Map;

  private routeSubscription?: Subscription;
  private gpsSubscription?: Subscription;
  private gpsRouteRequestSubscription?: Subscription;

  locations: CampusLocation[] = CAMPUS_LOCATIONS;

  source = '';
  destination = '';

  routeDistance: number | null = null;
  routeStatus = '';
  loading = false;
  isNavigationActive = false;

  private userMarker?: Marker;
  private gpsRouteInitialized = false;
  private gpsRouteRequestInProgress = false;
  private latestGpsPosition?: GPSPosition;

  remainingDistance: number | null = null;
  travelledDistance = 0;
  hasArrived = false;
  private arrivalConfirmationCount = 0;
  showArrivalBanner = false;

  private arrivalBannerTimeout?: ReturnType<typeof setTimeout>;

  private lastProgressDistance = 0;

  instructionState: NavigationInstructionState = {
    current: null,
    next: null,
    distanceToTurn: null
  };

  constructor(
    private routeApi: RouteApiService,
    private gpsLocationService: GpsLocationService,
    private navigationService: NavigationService,
    private mapRenderer: CampusMapRendererService,
    private cdr: ChangeDetectorRef,
    private reroutingService: ReroutingService,
    private turnByTurnService: TurnByTurnService,
    private navigationFeedback: NavigationFeedbackService
  ) {}

  ngAfterViewInit(): void {
    this.map = this.mapRenderer.initialize('campus-map');

    this.map.on('load', () => {
      this.mapRenderer.addCampusMarkers();
    });
  }

  findRoute(): void {

    if (!this.source || !this.destination) {
      this.routeStatus = 'Select both locations.';
      return;
    }

    if (this.source === this.destination) {
      this.routeStatus = 'Source and destination cannot be the same.';
      return;
    }

    /*
     * GPS route:
     * Reuse the latest accepted GPS fix. Do not restart GPS tracking
     * when the destination changes.
     */
    if (this.source === 'Your Location') {

      if (!this.latestGpsPosition) {
        this.routeStatus = 'Waiting for your GPS location...';
        return;
      }

      const position = this.latestGpsPosition;

      const nearest = this.navigationService.findNearestJunction(
        position.latitude,
        position.longitude
      );

      if (
        nearest &&
        nearest.distance - position.accuracy > 150
      ) {
        this.routeStatus = 'You appear to be outside the mapped campus area.';
        this.cdr.detectChanges();
        return;
      }

      if (position.accuracy > 50) {
        this.routeStatus = 'Waiting for better GPS accuracy...';
        this.cdr.detectChanges();
        return;
      }

      this.calculateInitialGPSRoute(position, this.destination);

      return;
    }

    const sourceLocation = this.locations.find(
      location => location.name === this.source
    );

    const destinationLocation = this.locations.find(
      location => location.name === this.destination
    );

    if (!sourceLocation || !destinationLocation) {
      this.routeStatus = 'Invalid location selected.';
      return;
    }

    this.routeSubscription?.unsubscribe();

    this.loading = true;
    this.routeStatus = 'Finding route...';
    this.routeDistance = null;

    this.clearRoute();

    this.routeSubscription = this.routeApi
      .getRoute(this.source, this.destination)
      .subscribe({

        next: (response: RouteResponse) => {
          this.loading = false;
          this.displayRoute(response);
        },

        error: error => {
          console.error('Route request failed:', error);

          this.loading = false;
          this.routeStatus = 'Unable to find route. Please try again.';
          this.clearRoute();
        }

      });
  }

  private displayRoute(
    response: RouteResponse,
    startCoordinates?: [number, number]
  ): void {

    this.routeDistance = response.distance;
    this.routeStatus = 'Route found successfully.';

    this.cdr.detectChanges();

    const success = this.mapRenderer.renderRoute(
      response,
      startCoordinates
    );
    if (!success) {
      this.routeStatus = 'Unable to display route.';
      this.routeDistance = null;
      return;
    }

    const coordinates = this.mapRenderer.getActiveRouteCoordinates();

    this.turnByTurnService.generateInstructions(
      response.path,
      coordinates
    );

    this.instructionState =
      this.turnByTurnService.getInstructionState(0);

    this.cdr.detectChanges();
  }

  clearRoute(): void {
    this.mapRenderer.clearRoute();

    this.hasArrived = false;

    this.lastProgressDistance = 0;
    this.travelledDistance = 0;
    this.remainingDistance = null;

    this.showArrivalBanner = false;

    if (this.arrivalBannerTimeout) {
      clearTimeout(this.arrivalBannerTimeout);
      this.arrivalBannerTimeout = undefined;
    }
  }

  swapLocations(): void {

    const temp = this.source;
    this.source = this.destination;
    this.destination = temp;

    this.routeSubscription?.unsubscribe();

    this.loading = false;
    this.clearRoute();

    this.routeDistance = null;
    this.routeStatus = '';

    this.onSourceChange();
  }

  onSourceChange(): void {

    if (this.source === 'Your Location') {
      this.startGPSTracking();
      return;
    }

    this.stopGPSTracking();
    this.hasArrived = false;
  }

  private startGPSTracking(): void {

    // Ensure only one browser GPS watch is active.
    this.stopGPSTracking();

    this.reroutingService.reset();
    this.gpsRouteInitialized = false;
    this.gpsRouteRequestInProgress = false;
    this.isNavigationActive = false;
    this.hasArrived = false;
    this.arrivalConfirmationCount = 0;

    this.clearRouteProgress();

    this.gpsSubscription = this.gpsLocationService
      .watchLocation()
      .subscribe({

        next: (position: GPSPosition) => {
          this.updateUserMarker(position);

          // Keep the latest position, even when GPS accuracy is poor.
          this.latestGpsPosition = position;

          const nearest = this.navigationService.findNearestJunction(
            position.latitude,
            position.longitude
          );

          // Confirm the user is outside, accounting for GPS uncertainty.
          if (nearest && nearest.distance - position.accuracy > 150) {
            this.routeStatus = 'You appear to be outside the mapped campus area.';
            this.gpsRouteInitialized = false;
            this.isNavigationActive = false;
            this.cdr.detectChanges();
            return;
          }

          if (position.accuracy > 50) {
            this.routeStatus = 'Waiting for better GPS accuracy...';
            this.cdr.detectChanges();
            return;
          }

          if (this.gpsRouteInitialized) {

            if (this.checkDestinationArrival(position)) {
              return;
            }

            this.mapRenderer.followUser([
              position.longitude,
              position.latitude
            ]);

            this.updateRouteProgress(position);
            this.handleRerouting(position);

            return;
          }

          /*
           * While a destination-change request is in flight, do not
           * start another request from the GPS watch.
           */
          if (!this.gpsRouteRequestInProgress && this.destination) {
            this.calculateInitialGPSRoute(position, this.destination);
          }
        },

        error: error => {
          console.error('GPS error:', error);

          this.isNavigationActive = false;
          this.gpsRouteInitialized = false;
          this.gpsRouteRequestInProgress = false;

          this.routeStatus = 'Unable to access your location.';

          this.cdr.detectChanges();

          this.stopGPSTracking();
        }

      });
  }

  private handleRerouting(position: GPSPosition): void {

    this.reroutingService.checkAndReroute(
      position,
      this.destination,
      this.mapRenderer.getActiveRouteCoordinates()
    ).subscribe({

      next: response => {
        if (!response) {
          return;
        }

        if (this.mapRenderer.renderRoute(response)) {

          this.navigationFeedback.notifyReroute();

          this.clearRouteProgress();

          this.routeDistance = response.distance;
          this.routeStatus = 'Route updated successfully.';

          const coordinates =
            this.mapRenderer.getActiveRouteCoordinates();

          this.turnByTurnService.generateInstructions(
            response.path,
            coordinates
          );

          this.instructionState =
            this.turnByTurnService.getInstructionState(0);

        } else {
          this.routeStatus = 'Unable to display the new route.';
        }

        this.cdr.detectChanges();
      },

      error: error => {
        console.error('Rerouting failed:', error);

        this.routeStatus = 'Rerouting failed.';
        this.cdr.detectChanges();
      }

    });
  }

  private calculateInitialGPSRoute(
    position: GPSPosition,
    destination: string = this.destination
  ): void {

    if (!destination) {
      this.routeStatus = 'Select a destination first.';
      return;
    }

    const nearest = this.navigationService.findNearestJunction(
      position.latitude,
      position.longitude
    );

    if (!nearest) {
      this.routeStatus = 'No nearby campus junction found.';
      return;
    }

    if (nearest.distance > 150) {
      this.routeStatus = 'You appear to be outside the mapped campus area.';
      this.cdr.detectChanges();
      return;
    }

    /*
     * Cancel the previous pending GPS route request. This prevents an
     * older destination response from replacing the latest destination.
     */
    this.gpsRouteRequestSubscription?.unsubscribe();

    this.gpsRouteRequestInProgress = true;
    this.gpsRouteInitialized = false;
    this.isNavigationActive = false;

    this.clearRoute();
    this.routeDistance = null;

    this.routeStatus = 'Calculating navigation route...';

    this.gpsRouteRequestSubscription = this.routeApi
      .getReroute(nearest.id, destination)
      .subscribe({

        next: response => {

          if (
            !response ||
            !Array.isArray(response.path) ||
            response.path.length < 2
          ) {
            this.routeStatus = 'No valid route found.';
            return;
          }

          this.displayRoute(response, [
            position.longitude,
            position.latitude
          ]);

          if (this.routeDistance === null) {
            this.gpsRouteInitialized = false;
            this.isNavigationActive = false;
            this.routeStatus = 'Unable to display route.';
            return;
          }

          this.gpsRouteInitialized = true;
          this.isNavigationActive = true;

          // Keep the camera following the current GPS position.
          if (this.latestGpsPosition) {
            this.mapRenderer.followUser([
              this.latestGpsPosition.longitude,
              this.latestGpsPosition.latitude
            ]);
          }

          this.routeStatus = 'Navigation started. Follow the directions.';

          this.cdr.detectChanges();
        },

        error: error => {
          console.error('GPS route calculation failed:', error);

          this.routeStatus = 'Unable to calculate navigation route.';
          this.gpsRouteInitialized = false;
          this.isNavigationActive = false;
          this.gpsRouteRequestInProgress = false;

          this.cdr.detectChanges();
        },

        complete: () => {
          this.gpsRouteRequestInProgress = false;
        }

      });
  }

  private updateUserMarker(position: GPSPosition): void {

    const coordinates: [number, number] = [
      position.longitude,
      position.latitude
    ];

    if (!this.userMarker) {

      const element = document.createElement('div');

      element.style.width = '18px';
      element.style.height = '18px';
      element.style.backgroundColor = '#4285F4';
      element.style.border = '3px solid white';
      element.style.borderRadius = '50%';
      element.style.boxShadow = '0 0 8px rgba(0,0,0,0.5)';

      this.userMarker = new Marker({ element })
        .setLngLat(coordinates)
        .addTo(this.map);

    } else {
      this.userMarker.setLngLat(coordinates);
    }
  }

  private clearRouteProgress(): void {

    this.lastProgressDistance = 0;
    this.travelledDistance = 0;
    this.remainingDistance = null;

    this.turnByTurnService.reset();

    this.instructionState = {
      current: null,
      next: null,
      distanceToTurn: null
    };
  }

  private stopGPSTracking(): void {

    this.gpsSubscription?.unsubscribe();
    this.gpsSubscription = undefined;

    this.routeApi.cancelRerouteRequest();
    this.gpsRouteRequestSubscription = undefined;

    this.gpsRouteRequestInProgress = false;
    this.gpsRouteInitialized = false;
    this.latestGpsPosition = undefined;
    this.isNavigationActive = false;

    this.userMarker?.remove();
    this.userMarker = undefined;
  }

  private updateRouteProgress(position: GPSPosition): void {

    const coordinates = this.mapRenderer.getActiveRouteCoordinates();

    const progress = this.navigationService.calculateRouteProgress(
      position.latitude,
      position.longitude,
      coordinates
    );

    if (!progress) {
      return;
    }

    // Prevent GPS fluctuations from moving progress backwards.
    this.lastProgressDistance = Math.max(
      this.lastProgressDistance,
      progress.travelledDistance
    );

    this.travelledDistance = this.lastProgressDistance;

    const totalDistance =
      progress.travelledDistance + progress.remainingDistance;

    this.remainingDistance = Math.max(
      0,
      totalDistance - this.lastProgressDistance
    );

    this.instructionState =
      this.turnByTurnService.getInstructionState(
        this.travelledDistance
      );

    this.mapRenderer.updateRouteProgress({
      ...progress,
      travelledDistance: this.lastProgressDistance,
      remainingDistance: this.remainingDistance
    });

    this.cdr.detectChanges();

    console.log('Route progress:', {
      travelled: Math.round(this.travelledDistance),
      remaining: Math.round(this.remainingDistance),
      distanceFromRoute: Math.round(progress.distanceFromRoute)
    });
  }

  private checkDestinationArrival(position: GPSPosition): boolean {

    const destinationLocation = this.locations.find(
      location => location.name === this.destination
    );

    if (!destinationLocation) {
      this.arrivalConfirmationCount = 0;
      return false;
    }

    const reached = destinationLocation.connectedNodes.some(nodeId => {

      const node = CAMPUS_NODES[nodeId];

      if (!node) {
        return false;
      }

      return this.navigationService.hasReachedDestination(
        position.latitude,
        position.longitude,
        [
          node.coordinates.longitude,
          node.coordinates.latitude
        ],
        position.accuracy
      );
    });

    if (!reached) {
      this.arrivalConfirmationCount = 0;
      return false;
    }

    this.arrivalConfirmationCount++;

    if (this.arrivalConfirmationCount < 2) {
      return false;
    }

    this.hasArrived = true;
    this.showArrivalBanner = true;

    this.mapRenderer.clearRemainingRoute();

    this.navigationFeedback.notifyArrival();

    this.routeStatus = `You have arrived at ${this.destination}. Refresh the page to start a new navigation session.`;

    this.gpsRouteInitialized = false;
    this.isNavigationActive = false;

    this.arrivalConfirmationCount = 0;

    if (this.arrivalBannerTimeout) {
      clearTimeout(this.arrivalBannerTimeout);
    }

    this.arrivalBannerTimeout = setTimeout(() => {
      this.showArrivalBanner = false;
      this.cdr.detectChanges();
    }, 5000);

    this.stopGPSTracking();

    this.cdr.detectChanges();

    return true;
  }

  ngOnDestroy(): void {

    this.routeSubscription?.unsubscribe();

    if (this.arrivalBannerTimeout) {
      clearTimeout(this.arrivalBannerTimeout);
    }

    this.stopGPSTracking();

    this.mapRenderer.destroy();
  }
}
