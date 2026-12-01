package Code;

import java.util.List;

public class RouteService {

    private final FloydWarshallRouter router;

    public RouteService() {
        router = new FloydWarshallRouter();
    }

    public RouteFinder.RouteResult findRoute(
            String source,
            String destination) {

        List<String> startPoints = CampusGraph.locations.get(source);
        List<String> endPoints = CampusGraph.locations.get(destination);

        if (startPoints == null || endPoints == null) {
            return null;
        }

        RouteFinder.RouteResult bestRoute = null;

        for (String start : startPoints) {
            for (String end : endPoints) {

                RoutingAlgorithm.PathResult result =
                        router.findShortestPath(start, end);

                if (result == null) {
                    continue;
                }

                if (bestRoute == null ||
                        result.distance < bestRoute.distance) {

                    bestRoute = new RouteFinder.RouteResult(
                            result.distance,
                            start,
                            end,
                            result.path
                    );
                }
            }
        }

        return bestRoute;
    }

    public RouteFinder.RouteResult findReroute(
            String currentJunction,
            String destination) {

        if (!CampusGraph.graph.containsKey(currentJunction)) {
            return null;
        }

        List<String> endPoints = CampusGraph.locations.get(destination);

        if (endPoints == null) {
            return null;
        }

        RouteFinder.RouteResult bestRoute = null;

        for (String end : endPoints) {

            RoutingAlgorithm.PathResult result =
                    router.findShortestPath(currentJunction, end);

            if (result == null) {
                continue;
            }

            if (bestRoute == null ||
                    result.distance < bestRoute.distance) {

                bestRoute = new RouteFinder.RouteResult(
                        result.distance,
                        currentJunction,
                        end,
                        result.path
                );
            }
        }

        return bestRoute;
    }
}
