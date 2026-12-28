import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Map, Marker } from 'maplibre-gl';

export interface PickedCoordinate {
  latitude: number;
  longitude: number;
}

@Injectable({
  providedIn: 'root'
})
export class CoordinatePickerService {

  private map: Map | null = null;
  private marker: Marker | null = null;

  private readonly pickingSubject = new BehaviorSubject<boolean>(false);
  private readonly coordinateSubject =
    new BehaviorSubject<PickedCoordinate | null>(null);

  readonly isPicking$ = this.pickingSubject.asObservable();
  readonly selectedCoordinate$ = this.coordinateSubject.asObservable();

  private readonly handleMapClick = (event: import('maplibre-gl').MapMouseEvent): void => {
    if (!this.pickingSubject.value) {
      return;
    }

    const coordinate: PickedCoordinate = {
      latitude: Number(event.lngLat.lat.toFixed(7)),
      longitude: Number(event.lngLat.lng.toFixed(7))
    };

    this.coordinateSubject.next(coordinate);

    this.marker?.remove();

    this.marker = new Marker({
      color: '#f97316',
      draggable: false
    })
      .setLngLat([coordinate.longitude, coordinate.latitude])
      .addTo(this.map!);
  };

  activate(map: Map): void {
    if (this.map && this.map !== map) {
      this.deactivate();
    }

    if (this.pickingSubject.value) {
      return;
    }

    this.map = map;
    this.map.on('click', this.handleMapClick);

    this.map.getCanvas().style.cursor = 'crosshair';

    this.pickingSubject.next(true);
  }

  deactivate(): void {
    if (this.map) {
      this.map.off('click', this.handleMapClick);
      this.map.getCanvas().style.cursor = '';
    }

    this.marker?.remove();
    this.marker = null;

    this.map = null;

    this.pickingSubject.next(false);
    this.coordinateSubject.next(null);
  }

  async copyCoordinates(): Promise<boolean> {
    const coordinate = this.coordinateSubject.value;

    if (!coordinate) {
      return false;
    }

    const text =
      `${coordinate.latitude}, ${coordinate.longitude}`;

    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  getSelectedCoordinate(): PickedCoordinate | null {
    return this.coordinateSubject.value;
  }

  isActive(): boolean {
    return this.pickingSubject.value;
  }
}
