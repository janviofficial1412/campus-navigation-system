import {
    API_BASE_URL,
    locations,
    junctionCoordinates,
    buildingEntrances,
    pathWaypoints
} from './config.js';

import { map, routeLayer } from './map.js';
import { navigationState } from './state.js';
import { updateTurnInstruction } from './navigation.js';


// Create location suggestions and initialize route search
export function initializeRouteSearch(startGpsNavigation) {

    const sourceInput = document.getElementById("source");
    const destinationInput = document.getElementById("destination");

    // Datalist for destination
    const locationList = document.createElement("datalist");
    locationList.id = "locationList";

    // Datalist for starting location
    const sourceLocationList = document.createElement("datalist");
    sourceLocationList.id = "sourceLocationList";

    locations.forEach(location => {

        // Add campus locations to destination suggestions
        const destinationOption = document.createElement("option");
        destinationOption.value = location;
        locationList.appendChild(destinationOption);

        // Add campus locations to source suggestions
        const sourceOption = document.createElement("option");
        sourceOption.value = location;
        sourceLocationList.appendChild(sourceOption);

    });

    // Add Your Location only to starting location suggestions
    const gpsOption = document.createElement("option");
    gpsOption.value = "Your Location";
    sourceLocationList.appendChild(gpsOption);

    document.body.appendChild(locationList);
    document.body.appendChild(sourceLocationList);

    sourceInput.setAttribute("list", "sourceLocationList");
    destinationInput.setAttribute("list", "locationList");


    // Find Route button
    document.getElementById("findRoute").addEventListener("click", async function () {

        const source = sourceInput.value.trim();
        const destination = destinationInput.value.trim();

        const result = document.getElementById("routeResult");

        // Validate destination
        if (!locations.includes(destination)) {
            result.textContent = "Please select a valid campus destination.";
            return;
        }

        // GPS navigation
        if (source === "Your Location") {

            result.textContent = "Getting your location and calculating route...";

            startGpsNavigation();
            return;
        }

        // Validate normal starting location
        if (!locations.includes(source)) {
            result.textContent = "Please select a valid campus starting location.";
            return;
        }

        if (source === destination) {
            result.textContent = "Starting location and destination cannot be the same.";
            return;
        }

        result.textContent = "Calculating shortest route...";

        try {

            const response = await fetch(
                `${API_BASE_URL}/route?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`
            );

            const data = await response.json();

            if (data.error) {
                result.textContent = data.error;
                return;
            }

            navigationState.activeDestination = destination;
            navigationState.offRouteCount = 0;

            result.innerHTML = `
                <strong>Starting Location:</strong> ${source}<br>
                <strong>Destination:</strong> ${destination}<br><br>
                <strong>Shortest Distance:</strong> ${data.distance} metres<br>
                <strong>Shortest Route:</strong> ${data.path.join(" → ")}
            `;

            drawRoute(data.path);

        } catch (error) {

            result.textContent = "Unable to connect to the Java server.";
            console.error(error);

        }

    });

}


// Draw only the portion of the route that has not been completed
export function renderRemainingRoute() {

    routeLayer.clearLayers();

    const activeRouteCoordinates =
        navigationState.activeRouteCoordinates;

    if (activeRouteCoordinates.length < 2) {
        return;
    }

    const remainingCoordinates = [];
    let distanceCovered = 0;

    for (let i = 0; i < activeRouteCoordinates.length - 1; i++) {

        const start = L.latLng(activeRouteCoordinates[i]);
        const end = L.latLng(activeRouteCoordinates[i + 1]);

        const segmentDistance = map.distance(start, end);

        if (
            distanceCovered + segmentDistance <
            navigationState.routeProgressMeters
        ) {
            distanceCovered += segmentDistance;
            continue;
        }

        if (remainingCoordinates.length === 0) {

            const distanceIntoSegment = Math.max(
                0,
                navigationState.routeProgressMeters - distanceCovered
            );

            const fraction = segmentDistance === 0
                ? 0
                : Math.min(1, distanceIntoSegment / segmentDistance);

            const remainingStart = L.latLng(
                start.lat + (end.lat - start.lat) * fraction,
                start.lng + (end.lng - start.lng) * fraction
            );

            remainingCoordinates.push(remainingStart);
        }

        remainingCoordinates.push(end);
        distanceCovered += segmentDistance;
    }

    if (remainingCoordinates.length >= 2) {

        L.polyline(remainingCoordinates, {
            color: "#e53935",
            weight: 6,
            opacity: 0.9
        }).addTo(routeLayer);
    }
}


// Draw the calculated route on the map
export function drawRoute(path) {

    navigationState.destinationReached = false;

    routeLayer.clearLayers();

    const allRouteCoordinates = [];

    // Build one continuous list of route coordinates
    for (let i = 0; i < path.length - 1; i++) {

        const start = path[i];
        const end = path[i + 1];

        const startPoint =
            junctionCoordinates[start] || buildingEntrances[start];

        const endPoint =
            junctionCoordinates[end] || buildingEntrances[end];

        if (!startPoint || !endPoint) {
            console.error("Coordinates missing for:", start, end);
            return;
        }

        let waypoints = pathWaypoints[`${start}-${end}`];

        // Check reverse direction if forward key doesn't exist
        if (!waypoints) {
            waypoints = [
                ...(pathWaypoints[`${end}-${start}`] || [])
            ].reverse();
        }

        const segmentCoordinates = [
            startPoint,
            ...waypoints,
            endPoint
        ];

        if (allRouteCoordinates.length === 0) {
            allRouteCoordinates.push(...segmentCoordinates);
        } else {
            allRouteCoordinates.push(...segmentCoordinates.slice(1));
        }
    }

    navigationState.activeRouteCoordinates = allRouteCoordinates;
    navigationState.routeProgressMeters = 0;

    renderRemainingRoute();

    map.fitBounds(L.latLngBounds(allRouteCoordinates), {
        padding: [40, 40]
    });

    updateTurnInstruction();
}