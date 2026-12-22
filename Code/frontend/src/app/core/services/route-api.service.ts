import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subscription} from 'rxjs';

import { RouteResponse } from '../models/route-response.model';
import { API_CONFIG } from '../config/api.config';

@Injectable({
  providedIn: 'root'
})
export class RouteApiService {

  private activeRerouteRequest?: Subscription;

  constructor(private http: HttpClient) {}

  getRoute(source: string, destination: string): Observable<RouteResponse> {
    this.activeRerouteRequest?.unsubscribe();
    this.activeRerouteRequest = undefined;

    const params = new HttpParams()
      .set('source', source)
      .set('destination', destination);

    return this.http.get<RouteResponse>(
      `${API_CONFIG.BASE_URL}/route`,
      { params }
    );
  }

  getReroute(
    junction: string,
    destination: string
  ): Observable<RouteResponse> {

    const params = new HttpParams()
      .set('junction', junction)
      .set('destination', destination);

    return new Observable(observer => {

      // Cancel any older reroute request.
      this.activeRerouteRequest?.unsubscribe();

      const request = this.http.get<RouteResponse>(
        `${API_CONFIG.BASE_URL}/reroute`,
        { params }
      ).subscribe({
        next: response => observer.next(response),
        error: error => observer.error(error),
        complete: () => observer.complete()
      });

      this.activeRerouteRequest = request;

      return () => {
        if (this.activeRerouteRequest === request) {
          this.activeRerouteRequest = undefined;
        }

        request.unsubscribe();
      };
    });
  }

  cancelRerouteRequest(): void {
    this.activeRerouteRequest?.unsubscribe();
    this.activeRerouteRequest = undefined;
  }

}
