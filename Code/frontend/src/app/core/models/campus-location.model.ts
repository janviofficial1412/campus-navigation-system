export interface CampusLocation {
  name: string;
  connectedNodes: string[];
  markerCoordinates?: {
    latitude: number;
    longitude: number;
  };
}
