import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

import { NavigationService } from './navigation.service';
import { RouteApiService } from './route-api.service';
import { GPSPosition } from './gps-location.service';
import { RouteResponse } from '../models/route-response.model';

@Injectable({
  providedIn: 'root'
})
export class ReroutingService {

  constructor(
    private navigationService: NavigationService,
    private routeApi: RouteApiService
  ) {}

  reroute(
    position: GPSPosition,
    destination: string
  ): Observable<RouteResponse | null> {

    const nearest = this.navigationService.findNearestJunction(
      position.latitude,
      position.longitude
    );

    if (!nearest) {
      return of(null);
    }

    const maxDistance = Math.min(
      60,
      Math.max(30, position.accuracy * 1.5)
    );

    if (nearest.distance > maxDistance) {
      return of(null);
    }

    return this.routeApi.getReroute(
      nearest.id,
      destination
    );
  }
}
