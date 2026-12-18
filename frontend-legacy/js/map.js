// Initialize LDCE Campus Map

export const map = L.map('map').setView(
    [23.03313, 72.54612],
    17
);

// Layer for displaying the calculated route
export const routeLayer = L.layerGroup().addTo(map);

// Normal street map
export const streetMap = L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        attribution: '&copy; OpenStreetMap contributors'
    }
);

// Satellite map
export const satelliteMap = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
        attribution: 'Tiles &copy; Esri'
    }
);

// Display street map by default
streetMap.addTo(map);

// Add map selection control
L.control.layers({
    "Street View": streetMap,
    "Satellite View": satelliteMap
}).addTo(map);