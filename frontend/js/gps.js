import { map } from './map.js';
import { navigationState } from './state.js';

import { API_BASE_URL, findNearestJunction } from './config.js';
import { drawRoute } from './routing.js';

import {
    updateRouteProgress,
    updateTurnInstruction,
    checkDestinationArrival,
    detectOffRoute
} from './navigation.js';


// Start live GPS tracking
export function startNavigation() {

    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }


    const destination = document.getElementById("destination").value.trim();

    if (!destination) {
        alert("Please enter a destination first.");
        return;
    }

    let routeInitialized = false;
    let routeRequestInProgress = false;


    // Prevent multiple GPS watchers
    if (navigationState.watchId !== null) {
        navigator.geolocation.clearWatch(navigationState.watchId);
    }

    navigationState.watchId = navigator.geolocation.watchPosition(
        async function (position) {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            const currentLocation = [latitude, longitude];

            // Set starting location to user's GPS location
            document.getElementById("source").value = "Your Location";

            // Create or update user's location marker
            if (navigationState.userMarker === null) {

                navigationState.userMarker = L.circleMarker(
                    currentLocation,
                    {
                        radius: 9,
                        color: "#ffffff",
                        weight: 3,
                        fillColor: "#1976d2",
                        fillOpacity: 1
                    }
                ).addTo(map);

                navigationState.userMarker.bindPopup("You are here!");

            } else {

                navigationState.userMarker.setLatLng(currentLocation);

            }

            // Calculate the route from the user's current location
            if (!routeInitialized && !routeRequestInProgress) {

                const nearest = findNearestJunction(latitude, longitude);

                console.log(
                    "Nearest junction:",
                    nearest.junction,
                    "Distance:",
                    nearest.distance,
                    "metres"
                );
                // Reject inaccurate GPS readings
                if (position.coords.accuracy > 50) {
                    document.getElementById("routeResult").textContent =
                        "GPS accuracy is too low. Waiting for a better location signal.";
                    return;
                }

                // Reject locations too far from mapped campus junctions
                if (nearest.distance > 150) {
                    document.getElementById("routeResult").textContent =
                        "You appear to be outside the mapped campus area.";
                    return;
                }

                routeRequestInProgress = true;

                try {

                    const response = await fetch(
                        `${API_BASE_URL}/reroute?junction=${encodeURIComponent(nearest.junction)}&destination=${encodeURIComponent(destination)}`
                    );

                    if (!response.ok) {
                        throw new Error("Could not calculate the route.");
                    }

                    const data = await response.json();

                    if (!data.path || data.path.length === 0) {
                        throw new Error("No route found.");
                    }

                    // Draw the new route on the map
                    // Draw the new route on the map
                    drawRoute(data.path);

                    // Display GPS route details
                    document.getElementById("routeResult").innerHTML = `
                    <strong>Starting Location:</strong> Your Location 📍<br>
                    <strong>Destination:</strong> ${destination}<br><br>
                    <strong>Shortest Distance:</strong> ${data.distance} metres<br>
                    <strong>Nearest Junction:</strong> ${nearest.junction}<br>
                    <strong>Shortest Route:</strong> ${data.path.join(" → ")}
                `;

                    navigationState.activeDestination = destination;
                    navigationState.offRouteCount = 0;

                    routeInitialized = true;

                    console.log("GPS route:", data.path);

                } catch (error) {

                    alert("Route error: " + error.message);

                } finally {

                    routeRequestInProgress = false;

                }

            }

            if (!routeInitialized) {
                return;
            }

            // Update progress along the route
            const distanceFromRoute = updateRouteProgress(
                currentLocation,
                position.coords.accuracy
            );

            // Check whether destination has been reached
            checkDestinationArrival(
                currentLocation,
                position.coords.accuracy
            );

            // Check whether user has moved off the route
            detectOffRoute(distanceFromRoute, position.coords.accuracy);

            // Update next-turn instruction
            updateTurnInstruction();

        },

        function (error) {

            alert("Location error: " + error.message);

        },

        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 15000
        }

    );
}

