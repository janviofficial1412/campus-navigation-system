import { CampusLocation } from '../models/campus-location.model';

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  { name: 'Main Building (Block 0)', connectedNodes: ['E1', 'E2', 'E3'] },
  { name: 'Library', connectedNodes: ['E4'] },
  { name: 'Admission Cell', connectedNodes: ['E5'] },
  { name: 'Block 2 – EC/Computer', connectedNodes: ['E6', 'E7', 'E8'] },
  { name: 'Block 3 – Civil Drawing Hall', connectedNodes: ['E9', 'E10'] },
  { name: 'Block 4 – Mechanical Drawing Hall', connectedNodes: ['E11', 'E12'] },
  { name: 'Block 5 – Students Store / Workshop', connectedNodes: ['E13'] },
  { name: 'Block 6 – Mechanical Engineering', connectedNodes: ['E14', 'E15', 'E16'] },
  { name: 'Block 7 – Chemical Engineering', connectedNodes: ['E17'] },
  { name: 'Block 8 – Textile Technology', connectedNodes: ['E18', 'E19'] },
  { name: 'Block 9 – EC Engineering', connectedNodes: ['E20'] },
  { name: 'Block 10 – Annexe', connectedNodes: ['E21', 'E22'] },
  { name: 'Tennis Court', connectedNodes: ['E31'] },
  { name: 'Canteen', connectedNodes: ['E25', 'E26'] },
  { name: 'Girls Hostel', connectedNodes: ['E23'] },
  { name: 'Civil Lawn', connectedNodes: ['E24'] },
  { name: 'Cricket Ground', connectedNodes: ['J7', 'J8', 'J11'] },
  { name: 'Hostel D', connectedNodes: ['E27'] },
  { name: 'Hostel A', connectedNodes: ['E28'] },
  { name: 'Hostel B', connectedNodes: ['E29'] },
  { name: 'Hostel C', connectedNodes: ['E30'] }
];
