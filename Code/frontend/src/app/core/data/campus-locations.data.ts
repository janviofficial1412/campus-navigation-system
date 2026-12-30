import { CampusLocation } from '../models/campus-location.model';

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  { name: 'Main Building (Block 0)', connectedNodes: ['E1', 'E2', 'E3', 'E33'] },
  { name: 'Library', connectedNodes: ['E4'] },
  { name: 'Admission Cell', connectedNodes: ['E5'] },
  { name: 'Block 2 – Computer/Civil/Electrical', connectedNodes: ['E6', 'E7', 'E8','E32'],
    markerCoordinates: {
      latitude: 23.0337577,
      longitude: 72.5477711
    }},
  { name: 'Block 3 – Civil Drawing Hall', connectedNodes: ['E9', 'E10'],
    markerCoordinates: {
      latitude: 23.0342391,
      longitude: 72.5470900
    }
  },
  { name: 'Block 4 – Mechanical Drawing Hall', connectedNodes: ['E11', 'E12'],
    markerCoordinates: {
      latitude: 23.0341997,
      longitude:  72.5465385
    }
  },
  { name: 'Block 5 – Students Store / Workshop', connectedNodes: ['E13'] },
  { name: 'Block 6 – Mechanical Engineering', connectedNodes: ['E14', 'E15', 'E16'],
    markerCoordinates: {
      latitude: 23.0334896,
      longitude: 72.5459075
    }
  },
  { name: 'Block 7 – Chemical Engineering', connectedNodes: ['E17'],
    markerCoordinates: {
      latitude: 23.0339779,
      longitude: 72.5448290
    }
  },
  { name: 'Block 8 – Textile Technology', connectedNodes: ['E18', 'E19'],
    markerCoordinates: {
      latitude: 23.0327419,
      longitude: 72.5455846
    }
  },
  { name: 'Block 9 – EC Engineering', connectedNodes: ['E20'],
    markerCoordinates: {
      latitude: 23.0321970,
      longitude: 72.5445719
    }
  },
  { name: 'Block 10 – Annexe', connectedNodes: ['E21', 'E22'] ,
    markerCoordinates: {
      latitude: 23.0331193,
      longitude: 72.5448066
    }
  },
  {
    name: 'Block 12 – New Chemical Department',
    connectedNodes: ['E34'],
    markerCoordinates: {
      latitude: 23.0314026,
      longitude: 72.5446281
    }
  },
  {
    name: 'Block 13 – New Computer/AI-ML Department',
    connectedNodes: ['E35'],
    markerCoordinates: {
      latitude: 23.0326871,
      longitude: 72.5449572
    }
  },
  { name: 'Tennis Court', connectedNodes: ['E31'] },
  { name: 'Canteen', connectedNodes: ['E25', 'E26'] },
  { name: 'Girls Hostel', connectedNodes: ['E23'] },
  { name: 'Civil Lawn', connectedNodes: ['E24'],
    markerCoordinates: {
      latitude: 23.0350616,
      longitude: 72.5466966
    }
  },
  {
    name: 'Main Gate',
    connectedNodes: ['E36'],
    markerCoordinates: {
      latitude: 23.035465,
      longitude: 72.546095
    }
  },
  {
    name: 'Hostel Gate',
    connectedNodes: ['E37'],
    markerCoordinates: {
      latitude: 23.032800,
      longitude: 72.549310
    }
  },
  { name: 'Cricket Ground', connectedNodes: ['J7', 'J8', 'J11'] },
  { name: 'Hostel A', connectedNodes: ['E28'] },
  { name: 'Hostel B', connectedNodes: ['E29'] },
  { name: 'Hostel C', connectedNodes: ['E30'] }
];
