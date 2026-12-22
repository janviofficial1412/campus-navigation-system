import { Injectable } from '@angular/core';
import { EMPTY, Observable, of } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { NavigationService } from './navigation.service';
import { RouteApiService } from './route-api.service';
import { GPSPosition } from './gps-location.service';
import { RouteResponse } from '../models/route-response.model';

@Injectable({
  providedIn: 'root'
})
export class ReroutingService {

  private offRouteCount = 0;
  private rerouteInProgress = false;
  private lastRerouteTime = 0;

  private readonly OFF_ROUTE_THRESHOLD = 30;
  private readonly REQUIRED_READINGS = 3;
  private readonly REROUTE_COOLDOWN = 8000;

  constructor(
    private navigationService: NavigationService,
    private routeApi: RouteApiService
  ) {}

  checkAndReroute(
    position: GPSPosition,
    destination: string,
    coordinates: [number, number][]
    ): Observable<RouteResponse | null> {

    const progress = this.navigationService.calculateRouteProgress(
      position.latitude,
      position.longitude,
      coordinates
    );

    if (!progress) {
      return EMPTY;
    }

    const accuracyAwareThreshold = Math.max(
      this.OFF_ROUTE_THRESHOLD,
      position.accuracy * 1.5
    );

    if (progress.distanceFromRoute > accuracyAwareThreshold) {
      this.offRouteCount++;
    } else {
      this.offRouteCount = 0;
      return EMPTY;
    }

    if (this.offRouteCount < this.REQUIRED_READINGS) {
      return EMPTY;
    }

    const now = Date.now();

    if (
      this.rerouteInProgress ||
      now - this.lastRerouteTime < this.REROUTE_COOLDOWN
    ) {
      return EMPTY;
    }

    this.rerouteInProgress = true;

    const nearest = this.navigationService.findNearestJunction(
      position.latitude,
      position.longitude
    );

    if (!nearest) {
      this.resetRequest();
      return of(null);
    }

    const maxDistance = Math.min(
      60,
      Math.max(30, position.accuracy * 1.5)
    );

    if (nearest.distance > maxDistance) {
      this.resetRequest();
      return of(null);
    }

    this.lastRerouteTime = now;
    return this.routeApi.getReroute(
      nearest.id,
      destination
    ).pipe(
      finalize(() => this.resetRequest())
    );
  }

  private resetRequest(): void {
    this.rerouteInProgress = false;
    this.offRouteCount = 0;
  }

  reset(): void {
    this.offRouteCount = 0;
    this.rerouteInProgress = false;
    this.lastRerouteTime = 0;
  }
}
