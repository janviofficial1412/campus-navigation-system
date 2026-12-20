import { Injectable } from '@angular/core';
import { CAMPUS_NODES } from '../data/campus-nodes.data';


export interface RouteProgress {
  travelledDistance: number;
  remainingDistance: number;
  distanceFromRoute: number;
  closestPoint: [number, number];
  segmentIndex: number;
}

export interface NearestJunction {
  id: string;
  distance: number;
}

@Injectable({
  providedIn: 'root'
})
export class NavigationService {

  findNearestJunction(
    latitude: number,
    longitude: number
  ): NearestJunction | null {

    let nearest: NearestJunction | null = null;

    for (const node of Object.values(CAMPUS_NODES)) {

      if (node.type !== 'junction') {
        continue;
      }

      const distance = this.calculateDistance(
        latitude,
        longitude,
        node.coordinates.latitude,
        node.coordinates.longitude
      );

      if (!nearest || distance < nearest.distance) {
        nearest = {
          id: node.id,
          distance
        };
      }
    }

    return nearest;
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {

    const R = 6371000;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );
  }

  calculateRouteProgress(
    latitude: number,
    longitude: number,
    coordinates: [number, number][]
  ): RouteProgress | null {

    if (!coordinates || coordinates.length < 2) {
      return null;
    }

    const segmentLengths: number[] = [];
    let totalDistance = 0;

    // Calculate cumulative route distance.
    for (let i = 0; i < coordinates.length - 1; i++) {

      const [lon1, lat1] = coordinates[i];
      const [lon2, lat2] = coordinates[i + 1];

      const distance = this.calculateDistance(
        lat1, lon1, lat2, lon2
      );

      segmentLengths.push(distance);
      totalDistance += distance;
    }

    let cumulativeDistance = 0;
    let bestDistance = Infinity;
    let bestProgress = 0;
    let bestPoint: [number, number] = coordinates[0];
    let bestSegment = 0;

    const earthRadius = 6371000;
    const referenceLatitude = latitude * Math.PI / 180;

    const toMeters = (lon: number, lat: number) => ({
      x: earthRadius * (lon - longitude) * Math.PI / 180
        * Math.cos(referenceLatitude),
      y: earthRadius * (lat - latitude) * Math.PI / 180
    });

    for (let i = 0; i < coordinates.length - 1; i++) {

      const start = coordinates[i];
      const end = coordinates[i + 1];

      const a = toMeters(start[0], start[1]);
      const b = toMeters(end[0], end[1]);

      const dx = b.x - a.x;
      const dy = b.y - a.y;

      const denominator = dx * dx + dy * dy;

      const t = denominator === 0
        ? 0
        : Math.max(0, Math.min(
          1,
          -(a.x * dx + a.y * dy) / denominator
        ));

      const projectedX = a.x + t * dx;
      const projectedY = a.y + t * dy;

      const distanceFromRoute = Math.sqrt(
        projectedX ** 2 + projectedY ** 2
      );

      if (distanceFromRoute < bestDistance) {

        bestDistance = distanceFromRoute;

        bestProgress =
          cumulativeDistance + t * segmentLengths[i];

        bestPoint = [
          start[0] + t * (end[0] - start[0]),
          start[1] + t * (end[1] - start[1])
        ];

        bestSegment = i;
      }

      cumulativeDistance += segmentLengths[i];
    }

    return {
      travelledDistance: bestProgress,
      remainingDistance: Math.max(0, totalDistance - bestProgress),
      distanceFromRoute: bestDistance,
      closestPoint: bestPoint,
      segmentIndex: bestSegment
    };
  }

  hasReachedDestination(
    latitude: number,
    longitude: number,
    destinationCoordinates: [number, number],
    accuracy: number
  ): boolean {

    if (accuracy > 30) {
      return false;
    }

    const [destinationLongitude, destinationLatitude] =
      destinationCoordinates;

    const distance = this.calculateDistance(
      latitude,
      longitude,
      destinationLatitude,
      destinationLongitude
    );

    return distance <= 20;
  }
}
