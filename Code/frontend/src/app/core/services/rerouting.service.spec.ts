import { of } from 'rxjs';
import { vi } from 'vitest';

import { ReroutingService } from './rerouting.service';
import { NavigationService } from './navigation.service';
import { RouteApiService } from './route-api.service';
import { GPSPosition } from './gps-location.service';
import { RouteResponse } from '../models/route-response.model';

describe('ReroutingService', () => {

  let service: ReroutingService;

  let navigationService: {
    calculateRouteProgress: ReturnType<typeof vi.fn>;
    findNearestJunction: ReturnType<typeof vi.fn>;
  };

  let routeApi: {
    getReroute: ReturnType<typeof vi.fn>;
  };

  const position: GPSPosition = {
    latitude: 23.034320,
    longitude: 72.546833,
    accuracy: 10
  };

  const coordinates: [number, number][] = [
    [72.546833, 23.034320],
    [72.547000, 23.034500]
  ];

  const mockResponse = {
    distance: 500,
    start: 'J1',
    end: 'E4',
    path: ['J1', 'J2', 'E4']
  } as RouteResponse;

  beforeEach(() => {

    navigationService = {
      calculateRouteProgress: vi.fn(),
      findNearestJunction: vi.fn()
    };

    routeApi = {
      getReroute: vi.fn()
    };

    service = new ReroutingService(
      navigationService as unknown as NavigationService,
      routeApi as unknown as RouteApiService
    );

    navigationService.calculateRouteProgress.mockReturnValue({
      distanceFromRoute: 50
    });

    navigationService.findNearestJunction.mockReturnValue({
      id: 'J5',
      distance: 20
    });

    routeApi.getReroute.mockReturnValue(of(mockResponse));

  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should trigger rerouting after three consecutive off-route readings', () => {

    service.checkAndReroute(position, 'Library', coordinates);
    service.checkAndReroute(position, 'Library', coordinates);

    expect(routeApi.getReroute).not.toHaveBeenCalled();

    service.checkAndReroute(position, 'Library', coordinates);

    expect(routeApi.getReroute).toHaveBeenCalledTimes(1);
    expect(routeApi.getReroute).toHaveBeenCalledWith('J5', 'Library');

  });

  it('should reset the off-route counter when the user returns to the route', () => {

    service.checkAndReroute(position, 'Library', coordinates);
    service.checkAndReroute(position, 'Library', coordinates);

    navigationService.calculateRouteProgress.mockReturnValue({
      distanceFromRoute: 10
    });

    service.checkAndReroute(position, 'Library', coordinates);

    navigationService.calculateRouteProgress.mockReturnValue({
      distanceFromRoute: 50
    });

    service.checkAndReroute(position, 'Library', coordinates);
    service.checkAndReroute(position, 'Library', coordinates);

    expect(routeApi.getReroute).not.toHaveBeenCalled();

  });

  it('should not reroute when no suitable junction is found', () => {

    navigationService.findNearestJunction.mockReturnValue(null);

    for (let i = 0; i < 3; i++) {
      service.checkAndReroute(position, 'Library', coordinates);
    }

    expect(routeApi.getReroute).not.toHaveBeenCalled();

  });

  it('should not reroute when the nearest junction is too far away', () => {

    navigationService.findNearestJunction.mockReturnValue({
      id: 'J5',
      distance: 100
    });

    for (let i = 0; i < 3; i++) {
      service.checkAndReroute(position, 'Library', coordinates);
    }

    expect(routeApi.getReroute).not.toHaveBeenCalled();

  });

  it('should respect the 8-second rerouting cooldown', () => {

    vi.useFakeTimers();

    try {

      vi.setSystemTime(new Date(10000));

      for (let i = 0; i < 3; i++) {
        service.checkAndReroute(position, 'Library', coordinates);
      }

      expect(routeApi.getReroute).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date(15000));

      for (let i = 0; i < 3; i++) {
        service.checkAndReroute(position, 'Library', coordinates);
      }

      expect(routeApi.getReroute).toHaveBeenCalledTimes(1);

    } finally {
      vi.useRealTimers();
    }

  });

  it('should not trigger rerouting when GPS inaccuracy explains the distance from route', () => {

    const inaccuratePosition: GPSPosition = {
      latitude: 23.034320,
      longitude: 72.546833,
      accuracy: 40
    };

    navigationService.calculateRouteProgress.mockReturnValue({
      distanceFromRoute: 50
    });

    for (let i = 0; i < 3; i++) {
      service.checkAndReroute(inaccuratePosition, 'Library', coordinates);
    }

    expect(routeApi.getReroute).not.toHaveBeenCalled();

  });

});

