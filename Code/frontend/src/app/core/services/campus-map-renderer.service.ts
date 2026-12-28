import { CoordinatePickerService } from './coordinate-picker.service';
import { Subscription } from 'rxjs';

import { Injectable } from '@angular/core';

import {
  Map,
  MapLayerMouseEvent,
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
import { RouteDirectionRendererService } from './route-direction-renderer.service';

import { RouteResponse } from '../models/route-response.model';
import { RouteProgress } from './navigation.service';

type LocationCategory = 'academic' | 'facility' | 'residence' | 'open';

interface ThemePalette {
  background: string;
  park: string;
  grass: string;
  wood: string;
  residential: string;
  school: string;
  hospital: string;
  pitch: string;
  water: string;
  waterway: string;
  sand: string;
  building: string;
  buildingOutline: string;
  building3d: string;
  road: string;
  roadCasing: string;
  path: string;
  pathCasing: string;
  text: string;
  textHalo: string;
  route: string;
  routeCasing: string;
  travelled: string;
  markerStroke: string;
  markerText: string;
  markerHalo: string;
  categories: Record<LocationCategory, string>;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

@Injectable({
  providedIn: 'root'
})
export class CampusMapRendererService {

  private map?: Map;

  private routeMarkers: Marker[] = [];
  private activeRouteCoordinates: [number, number][] = [];
  private autoFollowEnabled = true;

  private lastFollowCoordinates?: [number, number];
  private currentTheme: 'light' | 'dark' = 'light';

  private readonly themeStorageKey = 'campus-map-theme';

  private readonly navigationZoom = 18;
  private readonly navigationPitch = 60;
  private recenterButton?: HTMLButtonElement;
  private themeToggleButton?: HTMLElement;
  private themeToggleHandler?: () => void;
  private activePopup?: Popup;
  private lastFollowUpdateAt?: number;
  private coordinatePickerButton?: HTMLButtonElement;
  private coordinatePickerPanel?: HTMLDivElement;
  private coordinatePickerSubscription?: Subscription;

  private readonly campusLocationsSourceId = 'campus-locations';
  private readonly campusLocationsDotLayerId = 'campus-locations-dots';
  private readonly campusLocationsLabelLayerId = 'campus-locations-labels';

  private readonly travelledSourceId = 'travelled-route';
  private readonly remainingSourceId = 'remaining-route';

  private readonly travelledLayerId = 'travelled-route-line';
  private readonly remainingLayerId = 'remaining-route-line';

  private readonly travelledOutlineLayerId = 'travelled-route-outline';
  private readonly remainingOutlineLayerId = 'remaining-route-outline';

  private readonly lightPalette: ThemePalette = {
    background: '#f3f1e9',
    park: '#b8dfa5',
    grass: '#c9e8b5',
    wood: '#a9d19a',
    residential: '#eae7e0',
    school: '#ece7db',
    hospital: '#f0dede',
    pitch: '#c6dfb9',
    water: '#a9d5ed',
    waterway: '#8bbcd6',
    sand: '#e8dec6',
    building: '#d2bda5',
    buildingOutline: '#a9957e',
    building3d: '#bfa487',
    road: '#ffffff',
    roadCasing: '#c7c1b7',
    path: '#f7f5f0',
    pathCasing: '#cbc5ba',
    text: '#334155',
    textHalo: 'rgba(255, 255, 255, 0.92)',
    route: '#245ea8',
    routeCasing: '#ffffff',
    travelled: '#94a3b8',
    markerStroke: '#ffffff',
    markerText: '#232a33',
    markerHalo: 'rgba(255, 255, 255, 0.95)',
    categories: {
      academic: '#3b6998',
      facility: '#8a6d3b',
      residence: '#6d5c84',
      open: '#4d7c58'
    }
  };

  private readonly darkPalette: ThemePalette = {
    background: '#171c24',
    park: '#263d35',
    grass: '#294536',
    wood: '#203b30',
    residential: '#1c2129',
    school: '#22262e',
    hospital: '#2c2326',
    pitch: '#20332a',
    water: '#172e43',
    waterway: '#203a50',
    sand: '#282722',
    building: '#294542',
    buildingOutline: '#192f2e',
    building3d: '#365b55',
    road: '#424b57',
    roadCasing: '#1b2028',
    path: '#313945',
    pathCasing: '#1c222b',
    text: '#e5eaf0',
    textHalo: 'rgba(21, 25, 31, 0.88)',
    route: '#5390d9',
    routeCasing: '#11161d',
    travelled: '#64748b',
    markerStroke: '#15191f',
    markerText: '#e6ebf0',
    markerHalo: 'rgba(21, 25, 31, 0.92)',
    categories: {
      academic: '#6898cc',
      facility: '#c2a167',
      residence: '#9c8cb5',
      open: '#76a882'
    }
  };

  constructor(
    private routeDirectionRenderer: RouteDirectionRendererService,
    private coordinatePicker: CoordinatePickerService
  ) {}

  initialize(container: string): Map {

    const isMobile = window.innerWidth <= 768;

    this.currentTheme =
      localStorage.getItem(this.themeStorageKey) === 'dark'
        ? 'dark'
        : 'light';

    // Sync document theme immediately to avoid a light-to-dark flash on load.
    this.syncDocumentTheme();

    setWorkerUrl(
      new URL('maplibre-gl-worker.mjs', document.baseURI).href
    );

    this.map = new Map({
      container,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [72.546833, 23.034320],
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
      zoom: isMobile ? 17 : 16,
      minZoom: isMobile ? 16 : 16.5,
    });

    this.map.addControl(
      new NavigationControl({ visualizePitch: true }),
      'top-right'
    );

    this.setupThemeToggle();
    this.setupRecenterButton();
    this.setupCoordinatePicker();

    this.map.on('load', () => {
      this.applyMapTheme();
    });

    this.map.on('error', event => {
      console.error('MAP ERROR:', event.error);
    });

    this.map.on('dragstart', () => {
      this.autoFollowEnabled = false;
    });

    return this.map;
  }

  private getPalette(): ThemePalette {
    return this.currentTheme === 'dark'
      ? this.darkPalette
      : this.lightPalette;
  }

  private syncDocumentTheme(): void {
    document.documentElement.dataset['mapTheme'] = this.currentTheme;

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        this.currentTheme === 'dark' ? '#15191f' : '#f1efe9'
      );
    }
  }

  private setupThemeToggle(): void {

    const button = document.getElementById('map-theme-toggle');

    if (!button) return;

    if (this.themeToggleButton && this.themeToggleHandler) {
      this.themeToggleButton.removeEventListener(
        'click',
        this.themeToggleHandler
      );
    }

    const handleClick = (): void => {

      this.currentTheme =
        this.currentTheme === 'light' ? 'dark' : 'light';

      localStorage.setItem(
        this.themeStorageKey,
        this.currentTheme
      );

      this.applyMapTheme();
      this.updateThemeButton(button);
    };

    this.themeToggleButton = button;
    this.themeToggleHandler = handleClick;

    this.updateThemeButton(button);
    button.addEventListener('click', handleClick);
  }

  private setupRecenterButton(): void {
    if (!this.map) return;

    this.recenterButton?.remove();

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'recenter-button';
    button.setAttribute('aria-label', 'Recenter map');
    button.title = 'Recenter map';
    button.appendChild(this.createLocateIcon());

    button.addEventListener('click', () => {

      const isGpsFresh =
        this.lastFollowCoordinates &&
        this.lastFollowUpdateAt &&
        Date.now() - this.lastFollowUpdateAt <= 15000;

      if (isGpsFresh) {
        this.recenterOnUser([...this.lastFollowCoordinates!]);
      } else {
        this.lastFollowCoordinates = undefined;
        this.lastFollowUpdateAt = undefined;
        this.recenterOnCampus();
      }

    });

    this.recenterButton = button;
    this.map.getContainer().appendChild(button);
  }

  private updateThemeButton(button: HTMLElement): void {

    const icon = button.querySelector('.theme-icon');
    const label = button.querySelector('.theme-label');

    if (this.currentTheme === 'light') {
      icon?.replaceChildren(this.createMoonIcon());
      if (label) label.textContent = 'Dark mode';
      button.setAttribute('aria-label', 'Switch to dark map theme');
    } else {
      icon?.replaceChildren(this.createSunIcon());
      if (label) label.textContent = 'Light mode';
      button.setAttribute('aria-label', 'Switch to light map theme');
    }
  }

  private applyMapTheme(): void {

    this.syncDocumentTheme();

    if (!this.map || !this.map.isStyleLoaded()) return;

    const colors = this.getPalette();

    type SupportedPaintProperty =
      | 'background-color'
      | 'fill-color'
      | 'fill-outline-color'
      | 'line-color'
      | 'fill-extrusion-color'
      | 'fill-extrusion-opacity'
      | 'text-color'
      | 'text-halo-color'
      | 'text-halo-width'
      | 'icon-opacity'
      | 'text-opacity'
      | 'circle-color'
      | 'circle-stroke-color';

    const setPaint = (
      layer: string,
      property: SupportedPaintProperty,
      value: string | number | unknown[]
    ): void => {

      if (!this.map?.getLayer(layer)) return;

      try {
        this.map.setPaintProperty(layer, property, value as never);
      } catch {
        // Skip paint properties unsupported by a given style layer.
      }
    };

    setPaint('background', 'background-color', colors.background);

    setPaint('park', 'fill-color', colors.park);
    setPaint('landcover_grass', 'fill-color', colors.grass);
    setPaint('landcover_wood', 'fill-color', colors.wood);

    setPaint('landuse_residential', 'fill-color', colors.residential);
    setPaint('landuse_school', 'fill-color', colors.school);
    setPaint('landuse_hospital', 'fill-color', colors.hospital);
    setPaint('landuse_pitch', 'fill-color', colors.pitch);

    setPaint('water', 'fill-color', colors.water);
    setPaint('waterway_river', 'line-color', colors.waterway);
    setPaint('waterway_other', 'line-color', colors.waterway);

    setPaint('landcover_sand', 'fill-color', colors.sand);

    setPaint('building', 'fill-color', colors.building);
    setPaint('building', 'fill-outline-color', colors.buildingOutline);

    setPaint('building-3d', 'fill-extrusion-color', colors.building3d);
    setPaint('building-3d', 'fill-extrusion-opacity', 0.92);

    const customLayerIds = new Set([
      this.campusLocationsDotLayerId,
      this.campusLocationsLabelLayerId,
      this.travelledLayerId,
      this.travelledOutlineLayerId,
      this.remainingLayerId,
      this.remainingOutlineLayerId
    ]);

    const styleLayers = this.map.getStyle().layers ?? [];

    styleLayers.forEach(layer => {
      if (customLayerIds.has(layer.id)) return;

      const sourceLayer = 'source-layer' in layer ? layer['source-layer'] : undefined;

      // Keep roads, service tracks, and pedestrian paths clearly distinguished.
      if (
        layer.type === 'line' &&
        sourceLayer === 'transportation' &&
        !layer.id.includes('rail') &&
        !layer.id.includes('aeroway') &&
        !layer.id.includes('ferry')
      ) {
        const isPath =
          layer.id.includes('path') ||
          layer.id.includes('pedestrian') ||
          layer.id.includes('foot');
        const isCasing = layer.id.includes('casing');

        if (isPath) {
          setPaint(layer.id, 'line-color', isCasing ? colors.pathCasing : colors.path);
        } else {
          setPaint(layer.id, 'line-color', isCasing ? colors.roadCasing : colors.road);
        }
        return;
      }

      if (layer.type === 'symbol') {
        const paint = layer.paint ?? {};
        if ('text-color' in paint || layer.layout?.['text-field']) {
          setPaint(layer.id, 'text-color', colors.text);
          setPaint(layer.id, 'text-halo-color', colors.textHalo);
          setPaint(layer.id, 'text-halo-width', 1.4);
        }

        // Soften generic OSM POIs so campus location labels stay readable without clutter.
        if (layer.id.startsWith('poi')) {
          setPaint(layer.id, 'icon-opacity', 0.55);
          setPaint(layer.id, 'text-opacity', 0.55);
        }
      }
    });

    // Update campus marker layers when the theme changes.
    if (this.map.getLayer(this.campusLocationsDotLayerId)) {
      setPaint(this.campusLocationsDotLayerId, 'circle-color', [
        'match',
        ['get', 'category'],
        'academic', colors.categories.academic,
        'facility', colors.categories.facility,
        'residence', colors.categories.residence,
        'open', colors.categories.open,
        colors.categories.academic
      ]);
      setPaint(this.campusLocationsDotLayerId, 'circle-stroke-color', colors.markerStroke);
    }

    if (this.map.getLayer(this.campusLocationsLabelLayerId)) {
      setPaint(this.campusLocationsLabelLayerId, 'text-color', colors.markerText);
      setPaint(this.campusLocationsLabelLayerId, 'text-halo-color', colors.markerHalo);
    }

    // Update active route styling if a route is currently displayed.
    setPaint(this.remainingLayerId, 'line-color', colors.route);
    setPaint(this.remainingOutlineLayerId, 'line-color', colors.routeCasing);
    setPaint(this.travelledLayerId, 'line-color', colors.travelled);
    setPaint(this.travelledOutlineLayerId, 'line-color', colors.routeCasing);
  }

  addCampusMarkers(): void {

    if (!this.map) return;

    const displayedLocations = new Set<string>();

    const features: Array<{
      type: 'Feature';
      properties: {
        name: string;
        label: string;
        category: LocationCategory;
        categoryLabel: string;
        priority: number;
      };
      geometry: {
        type: 'Point';
        coordinates: [number, number];
      };
    }> = [];

    Object.values(CAMPUS_NODES).forEach(node => {

      if (node.type === 'junction') return;

      const location = CAMPUS_LOCATIONS.find(
        item => item.connectedNodes.includes(node.id)
      );

      if (!location || displayedLocations.has(location.name)) return;

      displayedLocations.add(location.name);

      const category = this.getLocationCategory(location.name);
      const coordinates: [number, number] = location.markerCoordinates
        ? [
          location.markerCoordinates.longitude,
          location.markerCoordinates.latitude
        ]
        : [
          node.coordinates.longitude,
          node.coordinates.latitude
        ];

      features.push({
        type: 'Feature',
        properties: {
          name: location.name,
          label: location.name,
          category,
          categoryLabel: this.getCategoryLabel(category),
          priority: this.getLocationPriority(location.name)
        },
        geometry: {
          type: 'Point',
          coordinates
        }
      });
    });

    const data = {
      type: 'FeatureCollection' as const,
      features
    };

    const existingSource = this.map.getSource(
      this.campusLocationsSourceId
    ) as GeoJSONSource | undefined;

    if (existingSource) {
      existingSource.setData(data);
      return;
    }

    const colors = this.getPalette();
    const fontStack = this.resolveMapFontStack();

    this.map.addSource(this.campusLocationsSourceId, {
      type: 'geojson',
      data
    });

    this.map.addLayer({
      id: this.campusLocationsDotLayerId,
      type: 'circle',
      source: this.campusLocationsSourceId,
      minzoom: 15.2,
      paint: {
        'circle-radius': [
          'interpolate', ['linear'], ['zoom'],
          16, 5,
          18, 6.5
        ],
        'circle-color': [
          'match',
          ['get', 'category'],
          'academic', colors.categories.academic,
          'facility', colors.categories.facility,
          'residence', colors.categories.residence,
          'open', colors.categories.open,
          colors.categories.academic
        ],
        'circle-stroke-width': 1.75,
        'circle-stroke-color': colors.markerStroke,
        'circle-opacity': [
          'interpolate', ['linear'], ['zoom'],
          15.2, 0,
          15.8, 1
        ],
        'circle-stroke-opacity': [
          'interpolate', ['linear'], ['zoom'],
          15.2, 0,
          15.8, 1
        ]
      }
    });

    this.map.addLayer({
      id: this.campusLocationsLabelLayerId,
      type: 'symbol',
      source: this.campusLocationsSourceId,
      minzoom: 15.8,
      layout: {
        'text-field': ['get', 'label'],
        'text-font': fontStack,
        'text-size': [
          'interpolate', ['linear'], ['zoom'],
          16, 11,
          18, 12.5
        ],
        'text-variable-anchor': ['top', 'bottom', 'right', 'left'],
        'text-radial-offset': 0.75,
        'text-justify': 'auto',
        'text-max-width': 10,
        'text-line-height': 1.2,
        'text-allow-overlap': false,
        'text-optional': true,
        'symbol-sort-key': ['get', 'priority']
      },
      paint: {
        'text-color': colors.markerText,
        'text-halo-color': colors.markerHalo,
        'text-halo-width': 1.6,
        'text-halo-blur': 0.3,
        'text-opacity': [
          'interpolate', ['linear'], ['zoom'],
          15.8, 0,
          16.4, 1
        ]
      }
    });

    this.map.on('click', this.campusLocationsDotLayerId, this.handleLocationClick);
    this.map.on('click', this.campusLocationsLabelLayerId, this.handleLocationClick);

    this.map.on('mouseenter', this.campusLocationsDotLayerId, this.handleLocationEnter);
    this.map.on('mouseleave', this.campusLocationsDotLayerId, this.handleLocationLeave);
    this.map.on('mouseenter', this.campusLocationsLabelLayerId, this.handleLocationEnter);
    this.map.on('mouseleave', this.campusLocationsLabelLayerId, this.handleLocationLeave);
  }

  private readonly handleLocationClick = (event: MapLayerMouseEvent): void => {
    if (!this.map) return;

    const feature = event.features?.[0];
    if (!feature || feature.geometry.type !== 'Point') return;

    const name = String(feature.properties?.['name'] ?? '');
    const categoryLabel = String(feature.properties?.['categoryLabel'] ?? '');
    const coordinates = feature.geometry.coordinates as [number, number];

    const popupContent = document.createElement('div');

    const title = document.createElement('strong');
    title.className = 'campus-popup-title';
    title.textContent = name;
    popupContent.appendChild(title);

    if (categoryLabel) {
      const subtitle = document.createElement('span');
      subtitle.className = 'campus-popup-category';
      subtitle.textContent = categoryLabel;
      popupContent.appendChild(subtitle);
    }

    this.activePopup?.remove();
    this.activePopup = new Popup({
      offset: 10,
      closeButton: true
    })
      .setLngLat(coordinates)
      .setDOMContent(popupContent)
      .addTo(this.map);
  };

  private readonly handleLocationEnter = (): void => {
    if (this.map) {
      this.map.getCanvas().style.cursor = 'pointer';
    }
  };

  private readonly handleLocationLeave = (): void => {
    if (this.map) {
      this.map.getCanvas().style.cursor = '';
    }
  };

  private resolveMapFontStack(): string[] {
    const layers = this.map?.getStyle()?.layers ?? [];
    for (const layer of layers) {
      if (layer.type === 'symbol') {
        const font = layer.layout?.['text-font'];
        if (Array.isArray(font) && font.length > 0 && typeof font[0] === 'string') {
          if (font[0].toLowerCase().includes('noto sans')) {
            return ['Noto Sans Bold'];
          }
          return [font[0]];
        }
      }
    }
    return ['Noto Sans Bold'];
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
    endElement.appendChild(this.createDestinationPin());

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
        anchor: 'bottom',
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

    const colors = this.getPalette();

    this.addRouteLayers(
      this.travelledSourceId,
      this.travelledOutlineLayerId,
      this.travelledLayerId,
      colors.travelled,
      colors.routeCasing
    );

    this.addRouteLayers(
      this.remainingSourceId,
      this.remainingOutlineLayerId,
      this.remainingLayerId,
      colors.route,
      colors.routeCasing
    );

    this.routeDirectionRenderer.addArrows(
      this.map,
      coordinates,
      response.path
    );

    const bounds = coordinates.reduce(
      (result, coordinate) => result.extend(coordinate),
      new LngLatBounds(coordinates[0], coordinates[0])
    );

    const isMobile = window.innerWidth <= 768;
    const isPanelOpen =
      document.querySelector('.route-panel-container')?.hasAttribute('open') ?? false;

    this.map.fitBounds(bounds, {
      padding: isMobile
        ? { top: 88, right: 48, bottom: 88, left: 48 }
        : { top: 72, right: 72, bottom: 72, left: isPanelOpen ? 368 : 72 },
      maxZoom: 18,
      duration: 750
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
    color: string,
    casingColor: string
  ): void {

    if (!this.map) return;

    const beforeLayer = this.map.getLayer(this.campusLocationsDotLayerId)
      ? this.campusLocationsDotLayerId
      : undefined;

    this.map.addLayer({
      id: outlineId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': casingColor,
        'line-width': 8,
        'line-opacity': 0.92
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    }, beforeLayer);

    this.map.addLayer({
      id: layerId,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': color,
        'line-width': 5,
        'line-opacity': 1
      },
      layout: {
        'line-cap': 'round',
        'line-join': 'round'
      }
    }, beforeLayer);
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

    this.routeDirectionRenderer.removeArrows(this.map);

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

    if (!this.map) return;

    this.lastFollowCoordinates = [...coordinates];

    if (!this.autoFollowEnabled) return;

    let bearing = this.map.getBearing();

    if (this.lastFollowCoordinates) {

      const [previousLng, previousLat] = this.lastFollowCoordinates;
      this.lastFollowUpdateAt = Date.now();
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

  recenterOnCampus(): void {
    if (!this.map) return;

    this.autoFollowEnabled = false;
    this.lastFollowCoordinates = undefined;

    const isMobile = window.innerWidth <= 768;

    this.map.easeTo({
      center: [72.546833, 23.034320],
      zoom: isMobile ? 17 : 16.5,
      pitch: 60,
      bearing: -20,
      duration: 750,
      easing: t => 1 - Math.pow(1 - t, 3)
    });
  }

  destroy(): void {

    if (this.themeToggleButton && this.themeToggleHandler) {
      this.themeToggleButton.removeEventListener(
        'click',
        this.themeToggleHandler
      );
      this.themeToggleButton = undefined;
      this.themeToggleHandler = undefined;
    }

    this.coordinatePicker.deactivate();

    this.coordinatePickerSubscription?.unsubscribe();
    this.coordinatePickerSubscription = undefined;

    this.coordinatePickerButton?.remove();
    this.coordinatePickerPanel?.remove();

    this.coordinatePickerButton = undefined;
    this.coordinatePickerPanel = undefined;

    this.recenterButton?.remove();
    this.recenterButton = undefined;

    this.activePopup?.remove();
    this.activePopup = undefined;

    this.clearRoute();

    if (this.map) {
      this.map.off('click', this.campusLocationsDotLayerId, this.handleLocationClick);
      this.map.off('click', this.campusLocationsLabelLayerId, this.handleLocationClick);
      this.map.off('mouseenter', this.campusLocationsDotLayerId, this.handleLocationEnter);
      this.map.off('mouseleave', this.campusLocationsDotLayerId, this.handleLocationLeave);
      this.map.off('mouseenter', this.campusLocationsLabelLayerId, this.handleLocationEnter);
      this.map.off('mouseleave', this.campusLocationsLabelLayerId, this.handleLocationLeave);

      if (this.map.isStyleLoaded()) {
        if (this.map.getLayer(this.campusLocationsLabelLayerId)) {
          this.map.removeLayer(this.campusLocationsLabelLayerId);
        }
        if (this.map.getLayer(this.campusLocationsDotLayerId)) {
          this.map.removeLayer(this.campusLocationsDotLayerId);
        }
        if (this.map.getSource(this.campusLocationsSourceId)) {
          this.map.removeSource(this.campusLocationsSourceId);
        }
      }
    }

    this.map?.remove();
    this.map = undefined;
  }

  private getLocationCategory(name: string): LocationCategory {
    const value = name.toLowerCase();

    if (
      value.includes('library') ||
      value.includes('canteen') ||
      value.includes('admission') ||
      value.includes('store') ||
      value.includes('workshop')
    ) {
      return 'facility';
    }

    if (value.includes('hostel')) {
      return 'residence';
    }

    if (
      value.includes('ground') ||
      value.includes('court') ||
      value.includes('lawn')
    ) {
      return 'open';
    }

    return 'academic';
  }

  private getCategoryLabel(category: LocationCategory): string {
    switch (category) {
      case 'facility':
        return 'Campus facility';
      case 'residence':
        return 'Hostel residence';
      case 'open':
        return 'Open space & sports';
      default:
        return 'Academic building';
    }
  }

  private getLocationPriority(name: string): number {
    const value = name.toLowerCase();

    if (value.includes('main building')) return 1;
    if (value.includes('library')) return 2;
    if (value.includes('admission')) return 3;
    if (value.includes('canteen')) return 4;
    if (value.includes('civil lawn')) return 5;
    if (value.includes('block ')) return 6;
    if (value.includes('hostel')) return 7;
    return 8;
  }

  private createSvgElement(
    width: number,
    height: number,
    viewBox: string,
    children: SVGElement[]
  ): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    children.forEach(child => svg.appendChild(child));
    return svg;
  }

  private createStrokePath(d: string, strokeWidth = 1.8): SVGPathElement {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', String(strokeWidth));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    return path;
  }

  private createCircle(
    cx: number,
    cy: number,
    r: number,
    strokeWidth = 1.8
  ): SVGCircleElement {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', String(cx));
    circle.setAttribute('cy', String(cy));
    circle.setAttribute('r', String(r));
    circle.setAttribute('stroke', 'currentColor');
    circle.setAttribute('stroke-width', String(strokeWidth));
    return circle;
  }

  private createMoonIcon(): SVGSVGElement {
    return this.createSvgElement(16, 16, '0 0 24 24', [
      this.createStrokePath('M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z')
    ]);
  }

  private createSunIcon(): SVGSVGElement {
    return this.createSvgElement(16, 16, '0 0 24 24', [
      this.createCircle(12, 12, 4),
      this.createStrokePath(
        'M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41'
      )
    ]);
  }

  private createLocateIcon(): SVGSVGElement {
    return this.createSvgElement(18, 18, '0 0 24 24', [
      this.createCircle(12, 12, 3),
      this.createCircle(12, 12, 7),
      this.createStrokePath('M12 2v3m0 14v3M2 12h3m14 0h3')
    ]);
  }

  private createDestinationPin(): SVGSVGElement {
    const pin = document.createElementNS(SVG_NS, 'path');
    pin.setAttribute(
      'd',
      'M14 1.5C7.1 1.5 1.5 7.1 1.5 14c0 8.6 11.1 19.4 11.6 19.9a1.25 1.25 0 0 0 1.8 0C15.4 33.4 26.5 22.6 26.5 14 26.5 7.1 20.9 1.5 14 1.5z'
    );
    pin.setAttribute('fill', 'var(--destination-pin, #c93b32)');
    pin.setAttribute('stroke', '#ffffff');
    pin.setAttribute('stroke-width', '2');

    const centerDot = document.createElementNS(SVG_NS, 'circle');
    centerDot.setAttribute('cx', '14');
    centerDot.setAttribute('cy', '13.5');
    centerDot.setAttribute('r', '4.5');
    centerDot.setAttribute('fill', '#ffffff');

    return this.createSvgElement(28, 36, '0 0 28 36', [pin, centerDot]);
  }

  private setupCoordinatePicker(): void {
    if (!this.map) return;

    this.coordinatePickerButton?.remove();
    this.coordinatePickerPanel?.remove();

    const container = this.map.getContainer();

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Pick Coordinates';

    Object.assign(button.style, {
      position: 'absolute',
      top: '12px',
      left: '12px',
      zIndex: '10',
      padding: '10px 14px',
      border: 'none',
      borderRadius: '8px',
      background: '#f97316',
      color: '#ffffff',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
    });

    const panel = document.createElement('div');

    Object.assign(panel.style, {
      display: 'none',
      position: 'absolute',
      top: '58px',
      left: '12px',
      zIndex: '10',
      width: '260px',
      padding: '14px',
      borderRadius: '10px',
      background: '#ffffff',
      color: '#1f2937',
      boxShadow: '0 3px 14px rgba(0,0,0,0.2)',
      fontSize: '13px'
    });

    const heading = document.createElement('strong');
    heading.textContent = 'Coordinate Picker';

    const instruction = document.createElement('p');
    instruction.textContent = 'Click anywhere on the map to capture coordinates.';

    const coordinates = document.createElement('p');
    coordinates.textContent = 'No coordinates selected yet.';
    coordinates.style.fontWeight = '600';
    coordinates.style.wordBreak = 'break-word';

    const copyButton = document.createElement('button');
    copyButton.textContent = 'Copy Coordinates';

    const closeButton = document.createElement('button');
    closeButton.textContent = 'Exit Picker';

    [copyButton, closeButton].forEach(item => {
      Object.assign(item.style, {
        padding: '8px 10px',
        marginRight: '6px',
        marginTop: '8px',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
      });
    });

    copyButton.style.background = '#e5e7eb';
    closeButton.style.background = '#fee2e2';

    panel.append(heading, instruction, coordinates, copyButton, closeButton);
    container.append(button, panel);

    button.addEventListener('click', () => {
      if (!this.map) return;

      this.coordinatePicker.activate(this.map);

      panel.style.display = 'block';
      button.style.display = 'none';
    });

    closeButton.addEventListener('click', () => {
      this.coordinatePicker.deactivate();

      panel.style.display = 'none';
      button.style.display = 'block';
    });

    copyButton.addEventListener('click', async () => {
      const copied = await this.coordinatePicker.copyCoordinates();

      copyButton.textContent = copied ? 'Copied!' : 'Nothing to copy';

      setTimeout(() => {
        copyButton.textContent = 'Copy Coordinates';
      }, 1500);
    });

    this.coordinatePickerSubscription =
      this.coordinatePicker.selectedCoordinate$.subscribe(coordinate => {
        if (!coordinate) {
          coordinates.textContent = 'No coordinates selected yet.';
          return;
        }

        coordinates.textContent =
          `Latitude: ${coordinate.latitude}\n` +
          `Longitude: ${coordinate.longitude}`;
      });

    this.coordinatePickerButton = button;
    this.coordinatePickerPanel = panel;
  }
}
