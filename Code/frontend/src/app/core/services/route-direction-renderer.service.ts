import { Injectable } from '@angular/core';
import { Map } from 'maplibre-gl';

import { CAMPUS_NODES } from '../data/campus-nodes.data';
import { TurnByTurnService } from './turn-by-turn.service';

interface LineFeature {
  type: 'Feature';
  properties: Record<string, never>;
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

interface ArrowFeature {
  type: 'Feature';
  properties: {
    bearing: number;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

@Injectable({
  providedIn: 'root'
})
export class RouteDirectionRendererService {

  private readonly lineSourceId = 'route-turn-arrow-lines';
  private readonly arrowSourceId = 'route-turn-arrow-heads';

  private readonly lineLayerId = 'route-turn-arrow-lines-layer';
  private readonly arrowLayerId = 'route-turn-arrow-heads-layer';

  private readonly arrowImageId = 'route-direction-arrow-head';

  private readonly turnExtensionMeters = 9;

  constructor(
    private readonly turnByTurnService: TurnByTurnService
  ) {}

  async addArrows(
    map: Map,
    coordinates: [number, number][],
    routePath: string[]
  ): Promise<void> {

    this.removeArrows(map);

    if (coordinates.length < 3 || routePath.length < 3) return;

    const instructions =
      this.turnByTurnService.generateInstructions(routePath, coordinates);

    const lineFeatures: LineFeature[] = [];
    const arrowFeatures: ArrowFeature[] = [];

    for (const instruction of instructions) {

      const junction = CAMPUS_NODES[instruction.junctionId];

      if (!junction) continue;

      const junctionIndex = coordinates.findIndex(
        coordinate =>
          Math.abs(coordinate[0] - junction.coordinates.longitude) < 1e-7 &&
          Math.abs(coordinate[1] - junction.coordinates.latitude) < 1e-7
      );

      if (
        junctionIndex < 1 ||
        junctionIndex >= coordinates.length - 1
      ) {
        continue;
      }

      const turnGeometry = this.createTurnGeometry(
        coordinates,
        junctionIndex
      );

      if (turnGeometry.length < 3) continue;

      const end = turnGeometry[turnGeometry.length - 1];
      const beforeEnd = turnGeometry[turnGeometry.length - 2];

      lineFeatures.push({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: turnGeometry
        }
      });

      arrowFeatures.push({
        type: 'Feature',
        properties: {
          bearing: this.calculateBearing(beforeEnd, end)
        },
        geometry: {
          type: 'Point',
          coordinates: end
        }
      });
    }

    if (!lineFeatures.length) return;

    await this.createArrowHeadImage(map);

    map.addSource(this.lineSourceId, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: lineFeatures
      }
    });

    map.addSource(this.arrowSourceId, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: arrowFeatures
      }
    });

    map.addLayer({
      id: this.lineLayerId,
      type: 'line',
      source: this.lineSourceId,
      paint: {
        'line-color': '#ffffff',
        'line-width': 2,
        'line-opacity': 1
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    });

    map.addLayer({
      id: this.arrowLayerId,
      type: 'symbol',
      source: this.arrowSourceId,
      layout: {
        'icon-image': this.arrowImageId,
        'icon-size': 0.35,
        'icon-rotate': ['get', 'bearing'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true
      }
    });
  }

  removeArrows(map: Map): void {

    if (map.getLayer(this.arrowLayerId)) {
      map.removeLayer(this.arrowLayerId);
    }

    if (map.getLayer(this.lineLayerId)) {
      map.removeLayer(this.lineLayerId);
    }

    if (map.getSource(this.arrowSourceId)) {
      map.removeSource(this.arrowSourceId);
    }

    if (map.getSource(this.lineSourceId)) {
      map.removeSource(this.lineSourceId);
    }
  }

  private createTurnGeometry(
    coordinates: [number, number][],
    junctionIndex: number
  ): [number, number][] {

    const before: [number, number][] = [];
    const after: [number, number][] = [];

    // Find start point
    let distance = 0;
    let startIndex = junctionIndex - 1;

    while (startIndex >= 0) {
      const segmentLength = this.getDistance(
        coordinates[startIndex],
        coordinates[startIndex + 1]
      );

      if (distance + segmentLength >= this.turnExtensionMeters) {
        const remaining = this.turnExtensionMeters - distance;

        const start = this.interpolatePoint(
          coordinates[startIndex + 1],
          coordinates[startIndex],
          remaining / segmentLength
        );

        before.push(start);
        break;
      }

      distance += segmentLength;
      startIndex--;
    }

    for (let i = startIndex + 1; i <= junctionIndex; i++) {
      before.push(coordinates[i]);
    }

    // Find end point
    distance = 0;

    for (let i = junctionIndex; i < coordinates.length - 1; i++) {
      const segmentLength = this.getDistance(
        coordinates[i],
        coordinates[i + 1]
      );

      if (distance + segmentLength >= this.turnExtensionMeters) {
        const remaining = this.turnExtensionMeters - distance;

        const end = this.interpolatePoint(
          coordinates[i],
          coordinates[i + 1],
          remaining / segmentLength
        );

        after.push(...coordinates.slice(junctionIndex + 1, i + 1));
        after.push(end);

        break;
      }

      distance += segmentLength;
    }

    return [...before, ...after];
  }

  private interpolatePoint(
    start: [number, number],
    end: [number, number],
    fraction: number
  ): [number, number] {

    return [
      start[0] + (end[0] - start[0]) * fraction,
      start[1] + (end[1] - start[1]) * fraction
    ];
  }

  private getDistance(
    a: [number, number],
    b: [number, number]
  ): number {

    const earthRadius = 6371000;

    const lat1 = a[1] * Math.PI / 180;
    const lat2 = b[1] * Math.PI / 180;

    const deltaLat = (b[1] - a[1]) * Math.PI / 180;
    const deltaLng = (b[0] - a[0]) * Math.PI / 180;

    const haversine =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLng / 2) ** 2;

    return 2 * earthRadius *
      Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  }

  private calculateBearing(
    from: [number, number],
    to: [number, number]
  ): number {

    const lat1 = from[1] * Math.PI / 180;
    const lat2 = to[1] * Math.PI / 180;

    const deltaLng = (to[0] - from[0]) * Math.PI / 180;

    const y = Math.sin(deltaLng) * Math.cos(lat2);

    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);

    return (
      Math.atan2(y, x) * 180 / Math.PI + 360
    ) % 360;
  }

  private createArrowHeadImage(map: Map): Promise<void> {

    return new Promise((resolve, reject) => {

      if (map.hasImage(this.arrowImageId)) {
        resolve();
        return;
      }

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="48"
             height="48"
             viewBox="0 0 48 48">

          <path
            d="M24 3 L43 27 L24 19 L5 27 Z"
            fill="#ffffff"
            stroke="#26313d"
            stroke-width="1"
            stroke-linejoin="round"
          />
        </svg>
      `;

      const image = new Image(48, 48);

      image.onload = () => {

        if (!map.hasImage(this.arrowImageId)) {
          map.addImage(this.arrowImageId, image);
        }

        resolve();
      };

      image.onerror = () => reject(
        new Error('Failed to load directional arrowhead')
      );

      image.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(svg);
    });
  }
}


