import { Injectable } from '@angular/core';

import {
  Map,
  Marker,
  Popup,
  NavigationControl,
  LngLatBounds,
  GeoJSONSource,
  setWorkerUrl
} from 'maplibre-gl';

import { CAMPUS_NODES } from '../data/campus-nodes.data';
import { CAMPUS_LOCATIONS } from '../data/campus-locations.data';
import { CAMPUS_PATH_WAYPOINTS } from '../data/campus-path-waypoints.data';

import { RouteResponse } from '../models/route-response.model';
import { RouteProgress } from './navigation.service';

@Injectable({
  providedIn: 'root'
})
export class CampusMapRendererService {

  private map?: Map;

  private campusMarkers: Marker[] = [];
  private routeMarkers: Marker[] = [];
  private activeRouteCoordinates: [number, number][] = [];
  private autoFollowEnabled = true;

  private lastFollowCoordinates?: [number, number];

  private readonly navigationZoom = 18;
  private readonly navigationPitch = 60;

  private readonly travelledSourceId = 'travelled-route';
  private readonly remainingSourceId = 'remaining-route';

  private readonly travelledLayerId = 'travelled-route-line';
  private readonly remainingLayerId = 'remaining-route-line';

  private readonly travelledOutlineLayerId = 'travelled-route-outline';
  private readonly remainingOutlineLayerId = 'remaining-route-outline';

  initialize(container: string): Map {

    setWorkerUrl(
      new URL('maplibre-gl-worker.mjs', document.baseURI).href
    );

    this.map = new Map({
      container,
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
      ],
      renderWorldCopies: false,
      minZoom: 17.0
    });

    this.map.addControl(
      new NavigationControl({ visualizePitch: true }),
      'top-right'
    );

    this.map.on('load', () => this.applyColorfulMapStyle());

    this.map.on('error', event => {
      console.error('MAP ERROR:', event.error);
    });

    this.map.on('dragstart', () => {
      this.autoFollowEnabled = false;
    });

    return this.map;
  }

  private applyColorfulMapStyle(): void {

    if (!this.map) return;

    this.map.setPaintProperty('background', 'background-color', '#f3f1e9');

    this.map.setPaintProperty('park', 'fill-color', '#b8dfa5');
    this.map.setPaintProperty('landcover_grass', 'fill-color', '#c9e8b5');
    this.map.setPaintProperty('landcover_wood', 'fill-color', '#a9d19a');

    this.map.setPaintProperty('landuse_residential', 'fill-color', '#eee9df');
    this.map.setPaintProperty('landuse_school', 'fill-color', '#f5e6b8');
    this.map.setPaintProperty('landuse_hospital', 'fill-color', '#f4d6d6');
    this.map.setPaintProperty('landuse_pitch', 'fill-color', '#a9d99a');

    this.map.setPaintProperty('water', 'fill-color', '#a9d5ed');
    this.map.setPaintProperty('waterway_river', 'line-color', '#8bc9e8');
    this.map.setPaintProperty('waterway_other', 'line-color', '#a9d5ed');

    this.map.setPaintProperty('landcover_sand', 'fill-color', '#eadbb5');
    this.map.setPaintProperty('building', 'fill-color', '#e6d8c7');

    this.map.setPaintProperty('building-3d', 'fill-extrusion-color', '#dfc5a8');
    this.map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 1);

    const roadLayers = [
      'road_motorway_link', 'road_service_track', 'road_link',
      'road_minor', 'road_secondary_tertiary', 'road_trunk_primary',
      'road_motorway', 'bridge_motorway_link', 'bridge_service_track',
      'bridge_link', 'bridge_street', 'bridge_secondary_tertiary',
      'bridge_trunk_primary', 'bridge_motorway'
    ];

    roadLayers.forEach(layer => {
      if (this.map?.getLayer(layer)) {
        this.map.setPaintProperty(layer, 'line-color', '#ffffff');
      }
    });

    const roadCasings = [
      'road_motorway_link_casing', 'road_service_track_casing',
      'road_link_casing', 'road_minor_casing',
      'road_secondary_tertiary_casing', 'road_trunk_primary_casing',
      'road_motorway_casing', 'bridge_motorway_link_casing',
      'bridge_service_track_casing', 'bridge_link_casing',
      'bridge_street_casing', 'bridge_secondary_tertiary_casing',
      'bridge_trunk_primary_casing', 'bridge_motorway_casing'
    ];

    roadCasings.forEach(layer => {
      if (this.map?.getLayer(layer)) {
        this.map.setPaintProperty(layer, 'line-color', '#d8d5ce');
      }
    });
  }

  addCampusMarkers(): void {

    if (!this.map) return;

    const displayedLocations = new Set<string>();

    Object.values(CAMPUS_NODES).forEach(node => {

      if (node.type === 'junction') return;

      const location = CAMPUS_LOCATIONS.find(
        item => item.connectedNodes.includes(node.id)
      );

      if (!location || displayedLocations.has(location.name)) return;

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
        .addTo(this.map!);

      this.campusMarkers.push(marker);
    });
  }

  renderRoute(response: RouteResponse): boolean {

    if (!this.map || !response || !Array.isArray(response.path)) {
      return false;
    }

    const routeNodes = response.path.map(id => CAMPUS_NODES[id]);

    if (routeNodes.some(node => !node)) {
      console.error('Unknown node in route:', response.path);
      return false;
    }

    const coordinates: [number, number][] = [];

    const addCoordinate = (coordinate: [number, number]): void => {

      const last = coordinates[coordinates.length - 1];

      if (!last || last[0] !== coordinate[0] || last[1] !== coordinate[1]) {
        coordinates.push(coordinate);
      }
    };

    for (let i = 0; i < routeNodes.length; i++) {

      const currentNode = routeNodes[i];

      addCoordinate([
        currentNode.coordinates.longitude,
        currentNode.coordinates.latitude
      ]);

      if (i === routeNodes.length - 1) break;

      const currentId = response.path[i];
      const nextId = response.path[i + 1];

      const forwardKey = `${currentId}-${nextId}`;
      const reverseKey = `${nextId}-${currentId}`;

      let waypoints = CAMPUS_PATH_WAYPOINTS[forwardKey];

      if (!waypoints) {
        waypoints = CAMPUS_PATH_WAYPOINTS[reverseKey]
          ? [...CAMPUS_PATH_WAYPOINTS[reverseKey]].reverse()
          : [];
      }

      for (const [latitude, longitude] of waypoints) {
        addCoordinate([longitude, latitude]);
      }
    }

    if (coordinates.length < 2) return false;

    this.clearRoute();
    this.activeRouteCoordinates = [...coordinates];

    const startElement = document.createElement('div');
    startElement.className = 'route-start-marker';

    const endElement = document.createElement('div');
    endElement.className = 'route-end-marker';

    this.routeMarkers.push(
      new Marker({
        element: startElement,
        rotationAlignment: 'viewport',
        pitchAlignment: 'viewport'
      })
        .setLngLat(coordinates[0])
        .addTo(this.map),

      new Marker({
        element: endElement,
        rotationAlignment: 'viewport',
        pitchAlignment: 'viewport'
      })
        .setLngLat(coordinates[coordinates.length - 1])
        .addTo(this.map)
    );

    const travelledData = this.createLineData([
      coordinates[0],
      coordinates[0]
    ]);

    const remainingData = this.createLineData(coordinates);

    this.map.addSource(this.travelledSourceId, {
      type: 'geojson',
      data: travelledData
    });

    this.map.addSource(this.remainingSourceId, {
      type: 'geojson',
      data: remainingData
    });

    this.addRouteLayers(
      this.travelledSourceId,
      this.travelledOutlineLayerId,
      this.travelledLayerId,
      '#9ca3af'
    );

    this.addRouteLayers(
      this.remainingSourceId,
      this.remainingOutlineLayerId,
      this.remainingLayerId,
      '#2563eb'
    );

    const bounds = coordinates.reduce(
      (result, coordinate) => result.extend(coordinate),
      new LngLatBounds(coordinates[0], coordinates[0])
    );

    this.map.fitBounds(bounds, {
      padding: 100,
      maxZoom: 18,
      duration: 1000
    });

    return true;
  }

  private createLineData(coordinates: [number, number][]) {
    return {
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates
      }
    };
  }

  private addRouteLayers(
    sourceId: string,
    outlineId: string,
    layerId: string,
    color: string
  ): void {

    if (!this.map) return;

    this.map.addLayer({
      id: outlineId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': '#ffffff',
        'line-width': 10,
        'line-opacity': 0.9
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    });

    this.map.addLayer({
      id: layerId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': color,
        'line-width': 6,
        'line-opacity': 1
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    });
  }

  updateRouteProgress(progress: RouteProgress): void {

    if (!this.map || !this.activeRouteCoordinates.length) return;

    const coordinates = this.activeRouteCoordinates;
    const index = progress.segmentIndex;

    if (index < 0 || index >= coordinates.length - 1) return;

    const travelledCoordinates = [
      ...coordinates.slice(0, index + 1),
      progress.closestPoint
    ] as [number, number][];

    const remainingCoordinates = [
      progress.closestPoint,
      ...coordinates.slice(index + 1)
    ] as [number, number][];

    const travelledSource = this.map.getSource(
      this.travelledSourceId
    ) as GeoJSONSource | undefined;

    const remainingSource = this.map.getSource(
      this.remainingSourceId
    ) as GeoJSONSource | undefined;

    if (!travelledSource || !remainingSource) return;

    travelledSource.setData(
      this.createLineData(
        travelledCoordinates.length >= 2
          ? travelledCoordinates
          : [coordinates[0], coordinates[0]]
      )
    );

    remainingSource.setData(
      this.createLineData(
        remainingCoordinates.length >= 2
          ? remainingCoordinates
          : [
            coordinates[coordinates.length - 1],
            coordinates[coordinates.length - 1]
          ]
      )
    );
  }

  clearRoute(): void {

    this.routeMarkers.forEach(marker => marker.remove());
    this.routeMarkers = [];
    this.activeRouteCoordinates = [];

    if (!this.map || !this.map.isStyleLoaded()) return;

    const layers = [
      this.travelledLayerId,
      this.travelledOutlineLayerId,
      this.remainingLayerId,
      this.remainingOutlineLayerId
    ];

    layers.forEach(id => {
      if (this.map?.getLayer(id)) {
        this.map.removeLayer(id);
      }
    });

    const sources = [
      this.travelledSourceId,
      this.remainingSourceId
    ];

    sources.forEach(id => {
      if (this.map?.getSource(id)) {
        this.map.removeSource(id);
      }
    });
  }

  getActiveRouteCoordinates(): [number, number][] {
    return this.activeRouteCoordinates;
  }

  followUser(coordinates: [number, number]): void {

    if (!this.map || !this.autoFollowEnabled) return;

    let bearing = this.map.getBearing();

    if (this.lastFollowCoordinates) {

      const [previousLng, previousLat] = this.lastFollowCoordinates;
      const [currentLng, currentLat] = coordinates;

      const latDifference = currentLat - previousLat;
      const lngDifference = currentLng - previousLng;

      const movement = Math.sqrt(
        latDifference * latDifference +
        lngDifference * lngDifference
      );

      // Ignore tiny GPS fluctuations.
      if (movement > 0.00003) {

        const previousLatitude = previousLat * Math.PI / 180;
        const currentLatitude = currentLat * Math.PI / 180;
        const longitudeDifference = lngDifference * Math.PI / 180;

        const y = Math.sin(longitudeDifference) *
          Math.cos(currentLatitude);

        const x =
          Math.cos(previousLatitude) * Math.sin(currentLatitude) -
          Math.sin(previousLatitude) *
          Math.cos(currentLatitude) *
          Math.cos(longitudeDifference);

        bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
      }
    }

    this.lastFollowCoordinates = [...coordinates];

    this.map.easeTo({
      center: coordinates,
      zoom: this.navigationZoom,
      pitch: this.navigationPitch,
      bearing,
      duration: 800,
      essential: true
    });
  }

  recenterOnUser(coordinates: [number, number]): void {

    this.autoFollowEnabled = true;
    this.lastFollowCoordinates = undefined;

    this.followUser(coordinates);
  }

  destroy(): void {

    this.clearRoute();

    this.campusMarkers.forEach(marker => marker.remove());
    this.campusMarkers = [];

    this.map?.remove();
    this.map = undefined;
  }
}
