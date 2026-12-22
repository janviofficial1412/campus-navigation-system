import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { GpsLocationService } from './gps-location.service';

describe('GpsLocationService', () => {

  let service: GpsLocationService;
  let successCallback: PositionCallback;
  let errorCallback: PositionErrorCallback;
  let clearWatchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    service = new GpsLocationService();

    clearWatchSpy = vi.fn();

    vi.stubGlobal('navigator', {
      geolocation: {
        watchPosition: vi.fn((success, error) => {
          successCallback = success;
          errorCallback = error;
          return 123;
        }),
        clearWatch: clearWatchSpy
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should emit GPS positions even when accuracy is above 50 metres', () => {
    const positions: any[] = [];

    service.watchLocation().subscribe(position => positions.push(position));

    successCallback({
      coords: { latitude: 23.03, longitude: 72.54, accuracy: 80 }
    } as GeolocationPosition);

    expect(positions).toHaveLength(1);
    expect(positions[0].accuracy).toBe(80);
  });

  it('should keep the observable active after temporary GPS errors', () => {
    let receivedPosition = false;

    service.watchLocation().subscribe({
      next: () => receivedPosition = true
    });

    errorCallback({
      code: 3,
      message: 'Timeout'
    } as GeolocationPositionError);

    successCallback({
      coords: { latitude: 23.03, longitude: 72.54, accuracy: 10 }
    } as GeolocationPosition);

    expect(receivedPosition).toBe(true);
  });

  it('should terminate the observable after permission denial', () => {
    let receivedError = false;

    service.watchLocation().subscribe({
      error: () => receivedError = true
    });

    errorCallback({
      code: 1,
      message: 'Permission denied'
    } as GeolocationPositionError);

    expect(receivedError).toBe(true);
  });

  it('should clear the GPS watcher when unsubscribed', () => {
    const subscription = service.watchLocation().subscribe();

    subscription.unsubscribe();

    expect(clearWatchSpy).toHaveBeenCalledWith(123);
  });

});
