import { junctionCoordinates } from './config.js';
import { map, routeLayer } from './map.js';
import { navigationState } from './state.js';
import { renderRemainingRoute, drawRoute } from './routing.js';


// Calculate bearing between two geographical points
function calculateBearing(start, end) {

    const lat1 = start[0] * Math.PI / 180;
    const lat2 = end[0] * Math.PI / 180;

    const lng1 = start[1] * Math.PI / 180;
    const lng2 = end[1] * Math.PI / 180;

    const y = Math.sin(lng2 - lng1) * Math.cos(lat2);

    const x =
        Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) *
        Math.cos(lng2 - lng1);

    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}


// Find the user's nearest point on the route and update progress
export function updateRouteProgress(currentLocation, accuracy) {

    const activeRouteCoordinates =
        navigationState.activeRouteCoordinates;

    if (activeRouteCoordinates.length < 2) {
        return Infinity;
    }

    const userLatLng = L.latLng(currentLocation);
    const userPoint = map.latLngToLayerPoint(userLatLng);

    let cumulativeDistance = 0;
    let closestDistance = Infinity;
    let nearestRouteDistance = Infinity;
    let closestProgress = navigationState.routeProgressMeters;

    for (let i = 0; i < activeRouteCoordinates.length - 1; i++) {

        const start = L.latLng(activeRouteCoordinates[i]);
        const end = L.latLng(activeRouteCoordinates[i + 1]);

        const startPoint = map.latLngToLayerPoint(start);
        const endPoint = map.latLngToLayerPoint(end);

        const closestPoint = L.LineUtil.closestPointOnSegment(
            userPoint,
            startPoint,
            endPoint
        );

        const nearestLatLng = map.layerPointToLatLng(closestPoint);
        const distanceFromRoute = map.distance(userLatLng, nearestLatLng);

        nearestRouteDistance = Math.min(
            nearestRouteDistance,
            distanceFromRoute
        );

        const segmentDistance = map.distance(start, end);

        const dx = endPoint.x - startPoint.x;
        const dy = endPoint.y - startPoint.y;
        const segmentLengthSquared = dx * dx + dy * dy;

        let fraction = 0;

        if (segmentLengthSquared > 0) {
            fraction = (
                (userPoint.x - startPoint.x) * dx +
                (userPoint.y - startPoint.y) * dy
            ) / segmentLengthSquared;

            fraction = Math.max(0, Math.min(1, fraction));
        }

        const candidateProgress =
            cumulativeDistance + segmentDistance * fraction;

        // Avoid moving progress backwards because of GPS fluctuations
        if (
            candidateProgress >= navigationState.routeProgressMeters - 5 &&
            distanceFromRoute < closestDistance
        ) {
            closestDistance = distanceFromRoute;
            closestProgress = candidateProgress;
        }

        cumulativeDistance += segmentDistance;
    }

    // Accept progress only when GPS is reasonably close to the route
    const allowedDistance = Math.min(
        60,
        Math.max(25, (accuracy || 0) * 1.5)
    );

    if (
        closestDistance <= allowedDistance &&
        closestProgress > navigationState.routeProgressMeters + 3
    ) {
        navigationState.routeProgressMeters = closestProgress;

        renderRemainingRoute();
        updateTurnInstruction();
    }

    return nearestRouteDistance;
}


// Find the next turn along the route
export function updateTurnInstruction() {

    const activeRouteCoordinates =
        navigationState.activeRouteCoordinates;

    if (navigationState.destinationReached) {
        return;
    }

    if (activeRouteCoordinates.length < 3) {
        return;
    }

    let cumulativeDistance = 0;
    let nextTurn = null;

    for (let i = 1; i < activeRouteCoordinates.length - 1; i++) {

        const previous = activeRouteCoordinates[i - 1];
        const current = activeRouteCoordinates[i];
        const next = activeRouteCoordinates[i + 1];

        const incomingBearing = calculateBearing(previous, current);
        const outgoingBearing = calculateBearing(current, next);

        const turnAngle =
            ((outgoingBearing - incomingBearing + 540) % 360) - 180;

        const segmentDistance = map.distance(
            L.latLng(previous),
            L.latLng(current)
        );

        if (
            Math.abs(turnAngle) >= 35 &&
            Math.abs(turnAngle) <= 150 &&
            cumulativeDistance + segmentDistance >=
            navigationState.routeProgressMeters
        ) {

            const distanceToTurn =
                cumulativeDistance +
                segmentDistance -
                navigationState.routeProgressMeters;

            nextTurn = {
                direction: turnAngle > 0 ? "right" : "left",
                distance: Math.round(distanceToTurn)
            };

            break;
        }

        cumulativeDistance += segmentDistance;
    }

    const directionBox = document.getElementById("nextDirection");

    if (!directionBox) return;

    if (!nextTurn) {
        directionBox.textContent =
            "⬆️ Continue straight to your destination.";
    } else if (nextTurn.distance <= 10) {
        directionBox.textContent =
            `➡️ Turn ${nextTurn.direction} now!`;
    } else {
        directionBox.textContent =
            `In ${nextTurn.distance} metres, turn ${nextTurn.direction}.`;
    }
}


// Destination Arrival Detection
export function checkDestinationArrival(currentLocation, accuracy) {

    const activeRouteCoordinates =
        navigationState.activeRouteCoordinates;

    if (
        navigationState.destinationReached ||
        activeRouteCoordinates.length === 0
    ) {
        return;
    }

    const destination =
        activeRouteCoordinates[activeRouteCoordinates.length - 1];

    const distance = map.distance(
        L.latLng(currentLocation),
        L.latLng(destination)
    );

    if (distance <= 20 && accuracy <= 30) {

        navigationState.destinationReached = true;

        const directionBox =
            document.getElementById("nextDirection");

        if (!directionBox) return;

        directionBox.textContent =
            "🏁 You've reached your destination!";
    }
}


// Wrong-turn / Off-route Detection
export function detectOffRoute(distanceFromRoute, accuracy) {

    if (
        !navigationState.activeDestination ||
        navigationState.destinationReached ||
        navigationState.rerouteInProgress ||
        !Number.isFinite(distanceFromRoute) ||
        !Number.isFinite(accuracy) ||
        accuracy > 50
    ) {
        return;
    }

    const allowedDistance = Math.min(
        60,
        Math.max(25, (accuracy || 0) * 1.5)
    );

    if (distanceFromRoute > allowedDistance){
        navigationState.offRouteCount++;
    } else {
        navigationState.offRouteCount = 0;
    }

    // Wait for 3 consecutive off-route GPS readings
    if (navigationState.offRouteCount >= 3) {

        navigationState.offRouteCount = 0;
        rerouteFromCurrentLocation(accuracy);
    }
}


// Request a new route from the nearest junction
async function rerouteFromCurrentLocation(accuracy) {

    if (
        !navigationState.activeDestination ||
        navigationState.rerouteInProgress ||
        !navigationState.userMarker
    ) {
        return;
    }

    navigationState.rerouteInProgress = true;

    document.getElementById("nextDirection").textContent =
        "🔄 Rerouting... Finding a new shortest route.";

    try {

        const currentLocation =
            navigationState.userMarker.getLatLng();

        let nearestJunction = null;
        let shortestDistance = Infinity;

        Object.entries(junctionCoordinates).forEach(
            ([junction, coordinates]) => {

                const distance = map.distance(
                    currentLocation,
                    L.latLng(coordinates)
                );

                if (distance < shortestDistance) {
                    shortestDistance = distance;
                    nearestJunction = junction;
                }
            }
        );

        // Only reroute if reasonably close to a known junction
        const allowedDistance = Math.min(
            60,
            Math.max(30, (accuracy || 0) * 1.5)
        );

        if (shortestDistance > allowedDistance) {

            console.log("No nearby junction for safe rerouting.");

            document.getElementById("nextDirection").textContent =
                "⚠️ You're away from the mapped junctions. Move closer to a junction to reroute.";

            return;
        }

        const response = await fetch(
            `http://localhost:8080/reroute?junction=${encodeURIComponent(nearestJunction)}&destination=${encodeURIComponent(navigationState.activeDestination)}`
        );

        if (!response.ok) {
            throw new Error("Rerouting request failed.");
        }

        const data = await response.json();

        if (!data.path || data.path.length === 0) {
            throw new Error("No valid route returned by the server.");
        }

        if (data.error) {

            console.log(data.error);

            document.getElementById("nextDirection").textContent =
                "⚠️ No alternative route found. Please continue towards the destination.";

            return;
        }

        // Replace the old route with the new route
        drawRoute(data.path);

        navigationState.offRouteCount = 0;

        const result = document.getElementById("routeResult");

        result.innerHTML = `
            <strong>Destination:</strong> ${navigationState.activeDestination}<br>
            <strong>Updated Distance:</strong> ${data.distance} metres<br>
            <strong>New Route:</strong> ${data.path.join(" → ")}
        `;

        document.getElementById("nextDirection").textContent =
            "Route updated. Continue towards the destination.";

        console.log("New route:", data.path);

    } catch (error) {

        console.error("Rerouting failed:", error);

        const directionBox = document.getElementById("nextDirection");

        if (directionBox) {
            directionBox.textContent =
                "🔄 Rerouting... Finding a new shortest route.";
        }

    } finally {
        navigationState.rerouteInProgress = false;
    }
}