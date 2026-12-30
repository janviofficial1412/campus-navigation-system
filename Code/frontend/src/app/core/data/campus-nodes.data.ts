import { CampusNode } from '../models/campus-node.model';

export const CAMPUS_NODES: Record<string, CampusNode> = {
  // Junctions
  J1:  { id: 'J1', type: 'junction', coordinates: { latitude: 23.032775, longitude: 72.549140 } },
  J2:  { id: 'J2', type: 'junction', coordinates: { latitude: 23.032667, longitude: 72.548647 } },
  J3:  { id: 'J3', type: 'junction', coordinates: { latitude: 23.032380, longitude: 72.547584 } },
  J4:  { id: 'J4', type: 'junction', coordinates: { latitude: 23.032256, longitude: 72.546452 } },
  J5:  { id: 'J5', type: 'junction', coordinates: { latitude: 23.032157, longitude: 72.545620 } },
  J6:  { id: 'J6', type: 'junction', coordinates: { latitude: 23.034394, longitude: 72.547369 } },
  J7:  { id: 'J7', type: 'junction', coordinates: { latitude: 23.034290, longitude: 72.546253 } },
  J8:  { id: 'J8', type: 'junction', coordinates: { latitude: 23.034137, longitude: 72.545143 } },
  J9:  { id: 'J9', type: 'junction', coordinates: { latitude: 23.035460, longitude: 72.547283 } },
  J10: { id: 'J10', type: 'junction', coordinates: { latitude: 23.035411, longitude: 72.546119 } },
  J12: {
    id: 'J12',
    type: 'junction',
    coordinates: { latitude: 23.0349612, longitude: 72.547343}
  },

  J11: {
    id: 'J11',
    type: 'junction',
    coordinates: { latitude: 23.0348201, longitude: 72.5461862}
  },
  J13: { id: 'J13', type: 'junction', coordinates: { latitude: 23.034063, longitude: 72.547369 } },
  J14: { id: 'J14', type: 'junction', coordinates: { latitude: 23.033925, longitude: 72.546302 } },
  J15: { id: 'J15', type: 'junction', coordinates: { latitude: 23.034320, longitude: 72.546833 } },
  J16: { id: 'J16', type: 'junction', coordinates: { latitude: 23.034004, longitude: 72.546876 } },
  J17: { id: 'J17', type: 'junction', coordinates: { latitude: 23.034486, longitude: 72.548476 } },

  // Building entrances
  E1:  { id: 'E1', type: 'entrance', coordinates: { latitude: 23.034652, longitude: 72.546802 } },
  E2:  { id: 'E2', type: 'entrance', coordinates: { latitude: 23.034366, longitude: 72.546506 } },
  E3:  { id: 'E3', type: 'entrance', coordinates: { latitude: 23.034440, longitude: 72.547144 } },
  E4:  { id: 'E4', type: 'entrance', coordinates: { latitude: 23.035069, longitude: 72.547520 } },
  E5:  { id: 'E5', type: 'entrance', coordinates: { latitude: 23.035020, longitude: 72.547956 } },
  E6:  { id: 'E6', type: 'entrance', coordinates: { latitude: 23.033845, longitude: 72.547542 } },
  E7:  { id: 'E7', type: 'entrance', coordinates: { latitude: 23.034359, longitude: 72.547930 } },
  E8:  { id: 'E8', type: 'entrance', coordinates: { latitude: 23.033043, longitude: 72.547918 } },
  E9:  { id: 'E9', type: 'entrance', coordinates: { latitude: 23.034184, longitude: 72.546931 } },
  E10: { id: 'E10', type: 'entrance', coordinates: { latitude: 23.034218, longitude: 72.547289 } },
  E11: { id: 'E11', type: 'entrance', coordinates: { latitude: 23.034129, longitude: 72.546351 } },
  E12: { id: 'E12', type: 'entrance', coordinates: { latitude: 23.034169, longitude: 72.546726 } },
  E13: { id: 'E13', type: 'entrance', coordinates: { latitude: 23.033699, longitude: 72.546909 } },
  E14: { id: 'E14', type: 'entrance', coordinates: { latitude: 23.034084, longitude: 72.546180 } },
  E15: { id: 'E15', type: 'entrance', coordinates: { latitude: 23.033176, longitude: 72.546286 } },
  E16: { id: 'E16', type: 'entrance', coordinates: { latitude: 23.033062, longitude: 72.545557 } },
  E17: { id: 'E17', type: 'entrance', coordinates: { latitude: 23.034065, longitude: 72.545048 } },
  E18: { id: 'E18', type: 'entrance', coordinates: { latitude: 23.032475, longitude: 72.545648 } },
  E19: { id: 'E19', type: 'entrance', coordinates: { latitude: 23.032593, longitude: 72.545504 } },
  E20: { id: 'E20', type: 'entrance', coordinates: { latitude: 23.032100, longitude: 72.544935 } },
  E21: { id: 'E21', type: 'entrance', coordinates: { latitude: 23.033082, longitude: 72.545165 } },
  E22: { id: 'E22', type: 'entrance', coordinates: { latitude: 23.032964, longitude: 72.544865 } },
  E23: { id: 'E23', type: 'entrance', coordinates: { latitude: 23.031013, longitude: 72.544667 } },
  E24: { id: 'E24', type: 'entrance', coordinates: { latitude: 23.034756, longitude: 72.546726 } },
  E25: { id: 'E25', type: 'entrance', coordinates: { latitude: 23.032662, longitude: 72.546663 } },
  E26: { id: 'E26', type: 'entrance', coordinates: { latitude: 23.032455, longitude: 72.546728 } },
  E28: { id: 'E28', type: 'entrance', coordinates: { latitude: 23.032164, longitude: 72.547646 } },
  E29: { id: 'E29', type: 'entrance', coordinates: { latitude: 23.032075, longitude: 72.546874 } },
  E30: { id: 'E30', type: 'entrance', coordinates: { latitude: 23.031996, longitude: 72.546072 } },
  E31: { id: 'E31', type: 'entrance', coordinates: { latitude: 23.032674, longitude: 72.547211 } },
  E32: {
    id: 'E32',
    type: 'entrance',
    coordinates: {
      latitude: 23.033716,
      longitude: 72.548512
    }
  },
  E33: {
    id: 'E33',
    type: 'entrance',
    coordinates: {
      latitude: 23.034732,
      longitude: 72.546819
    }
  },
  // Block 12 and Block 13 entrances
  E34: {
    id: 'E34',
    type: 'entrance',
    coordinates: {
      latitude: 23.0316583,
      longitude: 72.5448058
    }
  },
  E35: {
    id: 'E35',
    type: 'entrance',
    coordinates: {
      latitude: 23.0327015,
      longitude: 72.5452161
    }
  },

  E36: {
    id: 'E36',
    type: 'entrance',
    coordinates: {
      latitude: 23.035465,
      longitude: 72.546095
    }
  },
  E37: {
    id: 'E37',
    type: 'entrance',
    coordinates: {
      latitude: 23.032800,
      longitude: 72.549310
    }
  }
};
