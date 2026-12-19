import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { RouteResponse } from '../models/route-response.model';
import { API_CONFIG } from '../config/api.config';

@Injectable({
  providedIn: 'root'
})
export class RouteApiService {

  constructor(private http: HttpClient) {}

  getRoute(source: string, destination: string): Observable<RouteResponse> {

    const params = new HttpParams()
      .set('source', source)
      .set('destination', destination);

    return this.http.get<RouteResponse>(
      `${API_CONFIG.BASE_URL}/route`,
      { params }
    );
  }

  getReroute(junction: string, destination: string): Observable<RouteResponse> {

    const params = new HttpParams()
      .set('junction', junction)
      .set('destination', destination);

    return this.http.get<RouteResponse>(
      `${API_CONFIG.BASE_URL}/reroute`,
      { params }
    );
  }

}
