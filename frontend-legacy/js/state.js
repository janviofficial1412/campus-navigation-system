// Shared state for route tracking and navigation

export const navigationState = {
    activeRouteCoordinates: [],
    routeProgressMeters: 0,
    destinationReached: false,
    activeDestination: null,

    offRouteCount: 0,
    rerouteInProgress: false,

    userMarker: null,
    watchId: null
};