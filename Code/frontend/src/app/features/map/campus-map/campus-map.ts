import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import {
  Map,
  Marker,
  Popup,
  NavigationControl,
  setWorkerUrl
} from 'maplibre-gl';

import { CAMPUS_NODES } from '../../../core/data/campus-nodes.data';
import { CAMPUS_LOCATIONS } from '../../../core/data/campus-locations.data';

@Component({
  selector: 'app-campus-map',
  standalone: true,
  imports: [],
  templateUrl: './campus-map.html',
  styleUrl: './campus-map.scss'
})
export class CampusMapComponent implements AfterViewInit, OnDestroy {

  private map!: Map;
  private markers: Marker[] = [];

  ngAfterViewInit(): void {

    setWorkerUrl(
      new URL('maplibre-gl-worker.mjs', document.baseURI).href
    );

    this.map = new Map({
      container: 'campus-map',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [72.546833, 23.034320],
      zoom: 16,
      pitch: 60,
      bearing: -20,
      maxPitch: 85,
      maxTileCacheSize: 100,
      fadeDuration: 0,
      refreshExpiredTiles: false,

      maxBounds: [
        [72.5370, 23.0253],
        [72.5567, 23.0433]
      ]
    });

    this.map.addControl(
      new NavigationControl({
        visualizePitch: true
      }),
      'top-right'
    );

    this.map.on('load', () => {
      this.addCampusMarkers();
    });

    this.map.on('error', (event) => {
      console.error('MAP ERROR:', event.error);
    });
  }

  private addCampusMarkers(): void {

    const displayedLocations = new Set<string>();

    Object.values(CAMPUS_NODES).forEach(node => {

      // Junctions are used internally for routing only.
      if (node.type === 'junction') return;

      const location = CAMPUS_LOCATIONS.find(
        item => item.connectedNodes.includes(node.id)
      );

      if (!location) return;

      // Display each building/location only once.
      if (displayedLocations.has(location.name)) return;

      displayedLocations.add(location.name);

      const element = document.createElement('div');

      element.className = 'entrance-marker';
      element.textContent = location.name;

      const popupContent = document.createElement('div');

      const title = document.createElement('strong');
      title.textContent = location.name;

      popupContent.appendChild(title);

      const popup = new Popup({
        offset: 18,
        closeButton: true
      }).setDOMContent(popupContent);

      const marker = new Marker({
        element,
        anchor: 'center'
      })
        .setLngLat([
          node.coordinates.longitude,
          node.coordinates.latitude
        ])
        .setPopup(popup)
        .addTo(this.map);

      this.markers.push(marker);
    });

    console.log(
      `Added ${this.markers.length} campus location markers`
    );
  }

  ngOnDestroy(): void {
    this.markers.forEach(marker => marker.remove());
    this.map?.remove();
  }
}



