export const API_BASE_URL = "https://campus-navigation-system-xm1q.onrender.com";

// All campus locations
export const locations = [
    "Main Building (Block 0)",
    "Library",
    "Admission Cell",
    "Block 2 – EC/Computer",
    "Block 3 – Civil Drawing Hall",
    "Block 4 – Mechanical Drawing Hall",
    "Block 5 – Students Store / Workshop",
    "Block 6 – Mechanical Engineering",
    "Block 7 – Chemical Engineering",
    "Block 8 – Textile Technology",
    "Block 9 – EC Engineering",
    "Block 10 – Annexe",
    "Tennis Court",
    "Canteen",
    "Girls Hostel",
    "Civil Lawn",
    "Cricket Ground",
    "Hostel D",
    "Hostel A",
    "Hostel B",
    "Hostel C"
];


// Junction coordinates
export const junctionCoordinates = {
    J1: [23.032775, 72.549140],
    J2: [23.032667, 72.548647],
    J3: [23.032380, 72.547584],
    J4: [23.032256, 72.546452],
    J5: [23.032157, 72.545620],
    J6: [23.034394, 72.547369],
    J7: [23.034290, 72.546253],
    J8: [23.034137, 72.545143],
    J9: [23.035460, 72.547283],
    J10: [23.035411, 72.546119],
    J11: [23.034803, 72.546205],
    J12: [23.034937, 72.547342],
    J13: [23.034063, 72.547369],
    J14: [23.033925, 72.546302],
    J15: [23.034320, 72.546833],
    J16: [23.034004, 72.546876],
    J17: [23.034486, 72.548476]
};


// Building entrance coordinates
export const buildingEntrances = {
    E1: [23.034652, 72.546802],
    E2: [23.034366, 72.546506],
    E3: [23.034440, 72.547144],
    E4: [23.035069, 72.547520],
    E5: [23.035020, 72.547956],
    E6: [23.033845, 72.547542],
    E7: [23.034359, 72.547930],
    E8: [23.033043, 72.547918],
    E9: [23.034184, 72.546931],
    E10: [23.034218, 72.547289],
    E11: [23.034129, 72.546351],
    E12: [23.034169, 72.546726],
    E13: [23.033699, 72.546909],
    E14: [23.034084, 72.546180],
    E15: [23.033176, 72.546286],
    E16: [23.033062, 72.545557],
    E17: [23.034065, 72.545048],
    E18: [23.032475, 72.545648],
    E19: [23.032593, 72.545504],
    E20: [23.032100, 72.544935],
    E21: [23.033082, 72.545165],
    E22: [23.032964, 72.544865],
    E23: [23.031013, 72.544667],
    E24: [23.034756, 72.546726],
    E25: [23.032662, 72.546663],
    E26: [23.032455, 72.546728],
    E27: [23.032330, 72.548609],
    E28: [23.032164, 72.547646],
    E29: [23.032075, 72.546874],
    E30: [23.031996, 72.546072],
    E31: [23.032674, 72.547211]
};


// Confirmed campus walking connections
export const campusEdges = [
    ["J1", "J2", 49],
    ["J2", "J3", 118],
    ["J3", "J4", 116],
    ["J4", "J5", 77],
    ["J5", "J8", 232],
    ["J7", "J8", 100],
    ["J7", "J11", 48],
    ["J11", "J10", 75],
    ["J6", "J12", 42],
    ["J12", "J9", 70],
    ["J11", "J12", 114],
    ["J6", "J15", 61],
    ["J15", "J7", 58],
    ["J13", "J16", 59],
    ["J16", "J14", 58],
    ["J15", "J16", 31],
    ["J14", "J7", 40],
    ["J13", "J6", 37],
    ["J3", "J13", 189],
    ["J4", "J14", 186],
    ["J2", "J17", 201.7],
    ["J17", "J6", 111.9],

    // Building entrance connections
    ["E1", "J11", 60.9],
    ["E2", "J7", 25.1],
    ["E2", "J15", 33.6],
    ["E3", "J15", 33.2],
    ["E3", "J6", 22.2],
    ["E4", "J12", 21.6],
    ["E5", "J17", 119.4],

    // Block 2 – EC/Computer entrances
    ["E6", "J13", 33.2],
    ["E7", "J17", 53],
    ["E7", "J6", 57.4],
    ["J2", "E8", 147.7],
    ["J3", "E8", 99.6],

    // Block 3 – Civil Drawing Hall
    ["E9", "J15", 14.2],
    ["E9", "J16", 19.4],
    ["E10", "J6", 20.8],
    ["E10", "J13", 17.5],

    // Block 4 – Mechanical Drawing Hall
    ["E11", "J7", 18.4],
    ["E11", "J14", 24.7],
    ["E12", "J15", 22.8],
    ["E12", "J16", 28.9],

    // Block 5 – Students Store / Workshop
    ["E13", "J16", 28.9],

    // Block 6 – Mechanical Engineering
    ["E14", "J7", 25.1],
    ["E14", "J14", 25.5],
    ["E15", "J14", 86.9],
    ["E15", "J4", 107.5],
    ["J5", "E16", 129.7],
    ["J8", "E16", 173.7],

    // Block 7 – Chemical Engineering
    ["E17", "J8", 12.8],

    // Block 8 – Textile Technology
    ["J5", "E18", 35.0],
    ["J4", "E18", 110.2],
    ["J5", "E19", 70.0],
    ["J8", "E19", 180.0],

    // Block 9 – EC Engineering
    ["J5", "E20", 68.9],
    ["J8", "E20", 271.8],

    // Block 10 – Annexe
    ["J8", "E21", 124.1],
    ["J5", "E21", 131.4],
    ["J8", "E22", 169.2],
    ["J5", "E22", 150.6],

    // Girls Hostel
    ["J5", "E23", 171.7],

    // Civil Lawn
    ["J11", "E24", 59.5],
    ["J12", "E24", 57.6],

    // Canteen
    ["J4", "E25", 85.9],
    ["J14", "E25", 158.7],
    ["J4", "E26", 48.5],
    ["J3", "E26", 96.2],

    // Hostel D
    ["J2", "E27", 54],

    // Hostel A
    ["J3", "E28", 19],

    // Hostel B
    ["J3", "E29", 90.4],
    ["J4", "E29", 58],

    // Hostel C
    ["J4", "E30", 53],
    ["J5", "E30", 58],

    // Tennis Court
    ["J3", "E31", 68.6],
    ["J4", "E31", 118.1]
];


// Intermediate points for walking paths with bends
export const pathWaypoints = {
    "J2-J3": [
        [23.032448, 72.548244]
    ],

    "J5-J8": [
        [23.032187, 72.545466],
        [23.033006, 72.545311]
    ],

    "J11-J12": [
        [23.034749, 72.546419],
        [23.034709, 72.546788],
        [23.034788, 72.547083]
    ],

    "E5-J17": [
        [23.035155, 72.548041],
        [23.035180, 72.548148],
        [23.034992, 72.548352],
        [23.034810, 72.548438]
    ],

    "J2-E8": [
        [23.032466, 72.548240],
        [23.032431, 72.547907],
        [23.033043, 72.547912]
    ],

    "J3-E8": [
        [23.032431, 72.547907],
        [23.033043, 72.547912]
    ],

    "E11-J14": [[23.034109, 72.546281]],
    "E12-J15": [[23.034203, 72.546817]],
    "E12-J16": [[23.034203, 72.546817]],

    "E14-J7": [[23.034104, 72.546238]],
    "E14-J14": [[23.034104, 72.546238]],

    "E15-J14": [[23.033186, 72.546340]],
    "E15-J4": [[23.033186, 72.546340]],

    "J5-E16": [
        [23.032203, 72.545465],
        [23.032909, 72.545353],
        [23.032949, 72.545556]
    ],

    "J8-E16": [
        [23.032909, 72.545364],
        [23.032959, 72.545562]
    ],

    "J5-E18": [
        [23.032223, 72.545654]
    ],

    "J4-E18": [
        [23.032198, 72.545654]
    ],

    "J5-E19": [
        [23.032184, 72.545461],
        [23.032593, 72.545413]
    ],

    "J8-E19": [
        [23.032593, 72.545413]
    ],

    "J5-E20": [
        [23.032193, 72.545445]
    ],

    "J8-E20": [
        [23.032198, 72.545440]
    ],

    "J8-E21": [
        [23.033107, 72.545262]
    ],

    "J5-E21": [
        [23.032174, 72.545445],
        [23.033107, 72.545262]
    ],

    "J8-E22": [
        [23.032993, 72.545284]
    ],

    "J5-E22": [
        [23.032184, 72.545439],
        [23.032993, 72.545284]
    ],

    "J5-E23": [
        [23.031783, 72.544947],
        [23.031349, 72.544989],
        [23.031161, 72.544903]
    ],

    "J11-E24": [
        [23.034756, 72.546501]
    ],

    "J12-E24": [
        [23.034805, 72.547070]
    ],

    "J4-E25": [
        [23.032790, 72.546427],
        [23.032781, 72.546642]
    ],

    "J14-E25": [
        [23.032790, 72.546427],
        [23.032781, 72.546642]
    ],

    "J4-E26": [
        [23.032307, 72.546770]
    ],

    "J3-E26": [
        [23.032307, 72.546770]
    ],

    "J2-E27": [
        [23.032610, 72.548610]
    ],

    "J3-E29": [[23.032263, 72.546844]],
    "J4-E29": [[23.032263, 72.546844]],

    "J4-E30": [[23.032164, 72.546050]],
    "J5-E30": [[23.032164, 72.546050]],

    "J3-E31": [
        [23.032374, 72.547224]
    ],

    "J4-E31": [
        [23.032305, 72.547203]
    ]
};

// Find the nearest campus junction to the user's GPS location
export function findNearestJunction(latitude, longitude) {

    let nearestJunction = null;
    let minDistance = Infinity;

    for (const [junction, coordinates] of Object.entries(junctionCoordinates)) {

        const [junctionLat, junctionLng] = coordinates;

        const distance = mapDistance(
            latitude,
            longitude,
            junctionLat,
            junctionLng
        );

        if (distance < minDistance) {
            minDistance = distance;
            nearestJunction = junction;
        }
    }

    return {
        junction: nearestJunction,
        distance: minDistance
    };
}

// Calculate distance between two GPS coordinates in metres
function mapDistance(lat1, lon1, lat2, lon2) {

    const R = 6371000;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}