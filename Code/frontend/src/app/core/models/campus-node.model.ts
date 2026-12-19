import {GeoCoordinate} from './geo-coordinate.model';

export interface CampusNode {
  id: string;
  type: 'junction' | 'entrance';
  coordinates: GeoCoordinate;
}
