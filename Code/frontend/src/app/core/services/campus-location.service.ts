import { Injectable } from '@angular/core';

import { CampusLocation } from '../models/campus-location.model';
import { CAMPUS_LOCATIONS } from '../data/campus-locations.data';

@Injectable({
  providedIn: 'root'
})
export class CampusLocationService {
  getAllLocations(): CampusLocation[] {
    return CAMPUS_LOCATIONS;
  }

  searchLocations(query: string): CampusLocation[] {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return [];
    }

    return CAMPUS_LOCATIONS.filter(location =>
      location.name.toLowerCase().includes(normalizedQuery)
    );
  }

  getLocation(name: string): CampusLocation | undefined {
    const normalizedName = name.trim().toLowerCase();

    return CAMPUS_LOCATIONS.find(location =>
      location.name.toLowerCase() === normalizedName
    );
  }
}
