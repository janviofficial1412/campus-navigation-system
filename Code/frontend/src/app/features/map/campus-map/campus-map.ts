import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import {
  Map,
  NavigationControl,
  setWorkerUrl
} from 'maplibre-gl';

@Component({
  selector: 'app-campus-map',
  standalone: true,
  imports: [],
  templateUrl: './campus-map.html',
  styleUrl: './campus-map.scss'
})
export class CampusMapComponent implements AfterViewInit, OnDestroy {

  private map!: Map;

  ngAfterViewInit(): void {
    const startTime = performance.now();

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
    });

    this.map.addControl(
      new NavigationControl({
        visualizePitch: true
      }),
      'top-right'
    );

    this.map.on('load', () => {

      console.log('MAP LOADED');

      console.log(
        'Available sources:',
        this.map.getStyle().sources
      );

      const buildingLayers = this.map.getStyle().layers.filter(
        layer =>
          'source-layer' in layer &&
          layer['source-layer'] === 'building'
      );

      console.log(
        'Building layers:',
        buildingLayers
      );

    });

    console.log(
      'Map load time:',
      ((performance.now() - startTime) / 1000).toFixed(2),
      'seconds'
    );

    this.map.on('error', (event) => {
      console.error('MAP ERROR:', event.error);
    });

  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}


