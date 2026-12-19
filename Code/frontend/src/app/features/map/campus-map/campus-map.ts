import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  Map,
  Marker,
  Popup,
  NavigationControl,
  LngLatBounds,
  setWorkerUrl
} from 'maplibre-gl';

import { Subscription } from 'rxjs';

import { CAMPUS_NODES } from '../../../core/data/campus-nodes.data';
import { CAMPUS_LOCATIONS } from '../../../core/data/campus-locations.data';

import { CampusLocation } from '../../../core/models/campus-location.model';
import { RouteResponse } from '../../../core/models/route-response.model';

import { RouteApiService } from '../../../core/services/route-api.service';
import { CAMPUS_PATH_WAYPOINTS } from '../../../core/data/campus-path-waypoints.data';

@Component({
  selector: 'app-campus-map',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './campus-map.html',
  styleUrl: './campus-map.scss'
})
export class CampusMapComponent implements AfterViewInit, OnDestroy {

  private map!: Map;

  private markers: Marker[] = [];
  private routeMarkers: Marker[] = [];

  private routeSubscription?: Subscription;

  locations: CampusLocation[] = CAMPUS_LOCATIONS;

  source = '';
  destination = '';

  routeDistance: number | null = null;
  routeStatus = '';
  loading = false;

  private readonly routeSourceId = 'campus-route';
  private readonly routeLayerId = 'campus-route-line';
  private readonly routeOutlineLayerId = 'campus-route-outline';

  constructor(private routeApi: RouteApiService) {}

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
      ],
      renderWorldCopies: false,
      minZoom: 17.0,
    });

    this.map.addControl(
      new NavigationControl({
        visualizePitch: true
      }),
      'top-right'
    );

    this.map.on('load', () => {
      this.applyColorfulMapStyle();
      this.addCampusMarkers();
    });


    this.map.on('error', (event) => {
      console.error('MAP ERROR:', event.error);
    });
  }

  private applyColorfulMapStyle(): void {

    // Background and ground
    this.map.setPaintProperty('background', 'background-color', '#f3f1e9');

    // Green areas
    this.map.setPaintProperty('park', 'fill-color', '#b8dfa5');
    this.map.setPaintProperty('landcover_grass', 'fill-color', '#c9e8b5');
    this.map.setPaintProperty('landcover_wood', 'fill-color', '#a9d19a');

    // Residential and institutional areas
    this.map.setPaintProperty('landuse_residential', 'fill-color', '#eee9df');
    this.map.setPaintProperty('landuse_school', 'fill-color', '#f5e6b8');
    this.map.setPaintProperty('landuse_hospital', 'fill-color', '#f4d6d6');
    this.map.setPaintProperty('landuse_pitch', 'fill-color', '#a9d99a');

    // Water
    this.map.setPaintProperty('water', 'fill-color', '#a9d5ed');
    this.map.setPaintProperty('waterway_river', 'line-color', '#8bc9e8');
    this.map.setPaintProperty('waterway_other', 'line-color', '#a9d5ed');

    // Sand
    this.map.setPaintProperty('landcover_sand', 'fill-color', '#eadbb5');

    // Building footprints
    this.map.setPaintProperty('building', 'fill-color', '#e6d8c7');

    // 3D buildings
    this.map.setPaintProperty('building-3d', 'fill-extrusion-color', '#dfc5a8');
    this.map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 1);

    // Road surfaces
    const roadLayers = [
      'road_motorway_link',
      'road_service_track',
      'road_link',
      'road_minor',
      'road_secondary_tertiary',
      'road_trunk_primary',
      'road_motorway',
      'bridge_motorway_link',
      'bridge_service_track',
      'bridge_link',
      'bridge_street',
      'bridge_secondary_tertiary',
      'bridge_trunk_primary',
      'bridge_motorway'
    ];

    roadLayers.forEach(layer => {
      if (this.map.getLayer(layer)) {
        this.map.setPaintProperty(layer, 'line-color', '#ffffff');
      }
    });

    // Road outlines
    const roadCasings = [
      'road_motorway_link_casing',
      'road_service_track_casing',
      'road_link_casing',
      'road_minor_casing',
      'road_secondary_tertiary_casing',
      'road_trunk_primary_casing',
      'road_motorway_casing',
      'bridge_motorway_link_casing',
      'bridge_service_track_casing',
      'bridge_link_casing',
      'bridge_street_casing',
      'bridge_secondary_tertiary_casing',
      'bridge_trunk_primary_casing',
      'bridge_motorway_casing'
    ];

    roadCasings.forEach(layer => {
      if (this.map.getLayer(layer)) {
        this.map.setPaintProperty(layer, 'line-color', '#d8d5ce');
      }
    });

    console.log('Colourful campus map theme applied.');
  }

  private addCampusMarkers(): void {

    const displayedLocations = new Set<string>();

    Object.values(CAMPUS_NODES).forEach(node => {

      if (node.type === 'junction') return;

      const location = CAMPUS_LOCATIONS.find(
        item => item.connectedNodes.includes(node.id)
      );

      if (!location) return;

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

    if (!response || !Array.isArray(response.path)) {
      console.error('Invalid backend route response:', response);
      this.routeStatus = 'No route available for these locations.';
      this.routeDistance = null;
      return;
    }

    const routeNodes = response.path.map(nodeId => CAMPUS_NODES[nodeId]);

    if (routeNodes.some(node => !node)) {
      console.error('Unknown node in route:', response.path);
      this.routeStatus = 'Invalid route received.';
      this.routeDistance = null;
      return;
    }

    const coordinates: [number, number][] = [];

    const addCoordinate = (coordinate: [number, number]): void => {
      const last = coordinates[coordinates.length - 1];

      // Avoid duplicate consecutive coordinates.
      if (
        !last ||
        last[0] !== coordinate[0] ||
        last[1] !== coordinate[1]
      ) {
        coordinates.push(coordinate);
      }
    };

    for (let i = 0; i < routeNodes.length; i++) {

      const currentNode = routeNodes[i];

      // Add actual junction/building entrance coordinate.
      addCoordinate([
        currentNode.coordinates.longitude,
        currentNode.coordinates.latitude
      ]);

      // No segment after the final node.
      if (i === routeNodes.length - 1) {
        break;
      }

      const nextNodeId = response.path[i + 1];
      const currentNodeId = response.path[i];

      const forwardKey = `${currentNodeId}-${nextNodeId}`;
      const reverseKey = `${nextNodeId}-${currentNodeId}`;

      let waypoints = CAMPUS_PATH_WAYPOINTS[forwardKey];

      // If travelling in reverse, reverse waypoint order.
      if (!waypoints) {
        waypoints = CAMPUS_PATH_WAYPOINTS[reverseKey]
          ? [...CAMPUS_PATH_WAYPOINTS[reverseKey]].reverse()
          : [];
      }

      // Legacy waypoints are [latitude, longitude].
      // MapLibre requires [longitude, latitude].
      for (const [latitude, longitude] of waypoints) {
        addCoordinate([longitude, latitude]);
      }
    }

    if (coordinates.length < 2) {
      this.routeStatus = 'Invalid route received.';
      this.routeDistance = null;
      return;
    }

    // Remove previous route endpoint markers.
    this.routeMarkers.forEach(marker => marker.remove());
    this.routeMarkers = [];

    // Starting point: blue circle.
    const startElement = document.createElement('div');
    startElement.className = 'route-start-marker';

    // Destination: red Google Maps-style pin.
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

    const routeData = {
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates
      }
    };

    this.map.addSource(this.routeSourceId, {
      type: 'geojson',
      data: routeData
    });

    // White outline below the route.
    this.map.addLayer({
      id: this.routeOutlineLayerId,
      type: 'line',
      source: this.routeSourceId,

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

    // Main route line.
    this.map.addLayer({
      id: this.routeLayerId,
      type: 'line',
      source: this.routeSourceId,

      paint: {
        'line-color': '#2563eb',
        'line-width': 6,
        'line-opacity': 1
      },

      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    });

    const bounds = coordinates.reduce(
      (result, coordinate) => result.extend(coordinate),
      new LngLatBounds(coordinates[0], coordinates[0])
    );
    this.routeDistance = response.distance;
    this.routeStatus = 'Route found successfully.';
    this.map.fitBounds(bounds, {
      padding: 100,
      maxZoom: 18,
      duration: 1000
    });
  }

  private clearRoute(): void {

    this.routeMarkers.forEach(marker => marker.remove());
    this.routeMarkers = [];

    if (!this.map || !this.map.isStyleLoaded()) return;

    if (this.map.getLayer(this.routeLayerId)) {
      this.map.removeLayer(this.routeLayerId);
    }

    if (this.map.getLayer(this.routeOutlineLayerId)) {
      this.map.removeLayer(this.routeOutlineLayerId);
    }

    if (this.map.getSource(this.routeSourceId)) {
      this.map.removeSource(this.routeSourceId);
    }
  }

  ngOnDestroy(): void {

    this.routeSubscription?.unsubscribe();

    this.markers.forEach(marker => marker.remove());

    this.routeMarkers.forEach(marker => marker.remove());

    this.map?.remove();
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
}



