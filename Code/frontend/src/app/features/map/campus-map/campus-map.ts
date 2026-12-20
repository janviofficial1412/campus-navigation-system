import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';
import { NavigationService } from '../../../core/services/navigation.service';
import { ChangeDetectorRef } from '@angular/core';
import { CAMPUS_NODES } from '../../../core/data/campus-nodes.data';

import { FormsModule } from '@angular/forms';
import { GpsLocationService, GPSPosition } from '../../../core/services/gps-location.service';
import { CampusMapRendererService } from '../../../core/services/campus-map-renderer.service';
import { ReroutingService } from '../../../core/services/rerouting.service';

import {
  Map,
  Marker,
} from 'maplibre-gl';
import { TurnByTurnService } from '../../../core/services/turn-by-turn.service';
import { NavigationInstructionState } from '../../../core/services/turn-by-turn.service';

import { Subscription } from 'rxjs';

import { CAMPUS_LOCATIONS } from '../../../core/data/campus-locations.data';

import { CampusLocation } from '../../../core/models/campus-location.model';
import { RouteResponse } from '../../../core/models/route-response.model';

import { RouteApiService } from '../../../core/services/route-api.service';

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

  locations: CampusLocation[] = CAMPUS_LOCATIONS;

  source = '';
  destination = '';

  routeDistance: number | null = null;
  routeStatus = '';
  loading = false;

  private gpsSubscription?: Subscription;
  private userMarker?: Marker;
  private gpsRouteInitialized = false;
  private gpsRouteRequestInProgress = false;
  remainingDistance: number | null = null;
  travelledDistance = 0;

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
    private turnByTurnService: TurnByTurnService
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

    const sourceNode = sourceLocation.connectedNodes[0];
    const destinationNode = destinationLocation.connectedNodes[0];

    console.log('Source node:', sourceNode);
    console.log('Destination node:', destinationNode);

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

          console.log('Backend route response:', response);

          this.displayRoute(response);
        },

        error: (error) => {

          console.error('Route request failed:', error);

          this.loading = false;

          this.routeStatus = 'Unable to find route. Please try again.';

          this.clearRoute();
        }

      });
  }

  private displayRoute(response: RouteResponse): void {

    this.routeDistance = response.distance;
    this.routeStatus = 'Route found successfully.';

    this.cdr.detectChanges();

    const success = this.mapRenderer.renderRoute(response);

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
  }

  clearRoute(): void {
    this.mapRenderer.clearRoute();

    this.lastProgressDistance = 0;
    this.travelledDistance = 0;
    this.remainingDistance = null;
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
  }

  onSourceChange(): void {
    if (this.source === 'Your Location') {
      this.startGPSTracking();
    } else {
      this.stopGPSTracking();
    }
  }

  private startGPSTracking(): void {

    this.stopGPSTracking();
    this.reroutingService.reset();
    this.gpsRouteInitialized = false;
    this.gpsRouteRequestInProgress = false;

    this.clearRouteProgress();
    this.reroutingService.reset();

    this.gpsSubscription = this.gpsLocationService
      .watchLocation()
      .subscribe({

        next: (position: GPSPosition) => {

          this.updateUserMarker(position);

          if (position.accuracy > 50) {
            this.routeStatus = 'Waiting for better GPS accuracy...';
            return;
          }

          if (this.gpsRouteInitialized) {
            this.updateRouteProgress(position);
            this.handleRerouting(position);
            return;
          }

          if (!this.gpsRouteRequestInProgress) {
            this.calculateInitialGPSRoute(position);
          }

        },

        error: error => {
          console.error('GPS error:', error);
          this.routeStatus = 'Unable to access your location.';
          this.gpsRouteRequestInProgress = false;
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
        if (!response) return;

        if (this.mapRenderer.renderRoute(response)) {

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

  private calculateInitialGPSRoute(position: GPSPosition): void {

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
      return;
    }

    if (!this.destination) {
      this.routeStatus = 'Select a destination first.';
      return;
    }

    this.gpsRouteRequestInProgress = true;
    this.routeStatus = 'Calculating navigation route...';

    this.routeApi.getReroute(
      nearest.id,
      this.destination
    ).subscribe({

      next: (response) => {

        if (!response || !Array.isArray(response.path) || response.path.length < 2) {
          this.routeStatus = 'No valid route found.';
          return;
        }

        this.clearRoute();
        this.displayRoute(response);

        this.gpsRouteInitialized = true;

        this.routeStatus = `Navigation started from ${nearest.id}.`;

      },

      error: (error) => {

        console.error('GPS route calculation failed:', error);

        this.routeStatus = 'Unable to calculate navigation route.';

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

      this.userMarker = new Marker({
        element
      })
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

    if (!progress) return;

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

    // Update travelled and remaining route visualization.
    this.mapRenderer.updateRouteProgress(progress);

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

    if (reached) {
      this.routeStatus = `You have arrived at ${this.destination}.`;
      this.gpsRouteInitialized = false;
      this.stopGPSTracking();
      this.cdr.detectChanges();
    }

    return reached;
  }

  ngOnDestroy(): void {

    this.routeSubscription?.unsubscribe();

    this.stopGPSTracking();

    this.mapRenderer.destroy();
  }
}
