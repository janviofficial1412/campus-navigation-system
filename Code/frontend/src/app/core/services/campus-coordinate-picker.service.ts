import { Injectable } from '@angular/core';
import { Map, Popup, MapMouseEvent } from 'maplibre-gl';

@Injectable({
  providedIn: 'root'
})
export class CampusCoordinatePickerService {

  private map?: Map;
  private enabled = false;
  private toggleButton?: HTMLButtonElement;
  private popup?: Popup;

  private readonly handleMapClick = (event: MapMouseEvent): void => {

    if (!this.enabled || !this.map) return;

    const latitude = event.lngLat.lat;
    const longitude = event.lngLat.lng;

    const coordinates =
      `${latitude.toFixed(7)}, ${longitude.toFixed(7)}`;

    const content = document.createElement('div');
    content.style.padding = '8px';
    content.style.minWidth = '190px';

    const heading = document.createElement('strong');
    heading.textContent = 'Selected coordinates';

    const value = document.createElement('p');
    value.textContent = coordinates;
    value.style.margin = '10px 0';
    value.style.fontSize = '12px';

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.textContent = 'Copy coordinates';

    copyButton.style.padding = '7px 12px';
    copyButton.style.cursor = 'pointer';

    copyButton.addEventListener('click', async () => {

      try {
        await navigator.clipboard.writeText(coordinates);
        copyButton.textContent = 'Copied!';
      } catch {
        copyButton.textContent = 'Copy failed';
      }

    });

    content.append(heading, value, copyButton);

    this.popup?.remove();

    this.popup = new Popup({
      closeButton: true,
      offset: 12
    })
      .setLngLat(event.lngLat)
      .setDOMContent(content)
      .addTo(this.map);
  };

  attach(map: Map): void {

    this.map = map;

    const container = map.getContainer();

    this.toggleButton = document.createElement('button');

    this.toggleButton.type = 'button';
    this.toggleButton.textContent = '📍 Pick coordinates: OFF';

    Object.assign(this.toggleButton.style, {
      position: 'absolute',
      top: '70px',
      left: '15px',
      zIndex: '1000',
      padding: '10px 14px',
      background: '#ffffff',
      color: '#1e293b',
      border: '1px solid #cbd5e1',
      borderRadius: '8px',
      fontSize: '12px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
    });

    this.toggleButton.addEventListener('click', () => {
      this.toggle();
    });

    container.appendChild(this.toggleButton);

    map.on('click', this.handleMapClick);
  }

  private toggle(): void {

    this.enabled = !this.enabled;

    if (this.toggleButton) {
      this.toggleButton.textContent =
        this.enabled
          ? '📍 Pick coordinates: ON'
          : '📍 Pick coordinates: OFF';

      this.toggleButton.style.background =
        this.enabled ? '#dcfce7' : '#ffffff';
    }

    this.map?.getCanvas().style.setProperty(
      'cursor',
      this.enabled ? 'crosshair' : ''
    );

    if (!this.enabled) {
      this.popup?.remove();
    }
  }

  detach(): void {

    if (this.map) {
      this.map.off('click', this.handleMapClick);
      this.map.getCanvas().style.cursor = '';
    }

    this.popup?.remove();
    this.toggleButton?.remove();

    this.popup = undefined;
    this.toggleButton = undefined;
    this.map = undefined;
    this.enabled = false;
  }
}
