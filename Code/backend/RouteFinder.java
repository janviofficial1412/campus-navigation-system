package Code.backend;

import java.util.List;

public class RouteFinder {

    // Stores the result of a route calculation
    static class RouteResult {
        int distance;
        String start;
        String end;
        List<String> path;

        RouteResult(int distance, String start, String end, List<String> path) {
            this.distance = distance;
            this.start = start;
            this.end = end;
            this.path = path;
        }
    }

    // Routing service handles the actual algorithm
    private static final RouteService routeService = new RouteService();

    // Find the shortest route between two locations
    static RouteResult findRoute(String source, String destination) {
        return routeService.findRoute(source, destination);
    }

    // Find a new route from the current junction
    static RouteResult findReroute(String currentJunction, String destination) {
        return routeService.findReroute(currentJunction, destination);
    }
}