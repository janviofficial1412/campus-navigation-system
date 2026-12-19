import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

@Injectable({
  providedIn: 'root'
})
export class GpsLocationService {

  watchLocation(): Observable<GPSPosition> {

    return new Observable<GPSPosition>(observer => {

      if (!navigator.geolocation) {
        observer.error('Geolocation is not supported by this browser.');
        return;
      }

      const watchId = navigator.geolocation.watchPosition(

        position => {
          observer.next({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },

        error => {
          observer.error(error);
        },

        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000
        }

      );

      return () => {
        navigator.geolocation.clearWatch(watchId);
      };

    });
  }
}
