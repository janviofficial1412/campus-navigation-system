package Code.backend;

import java.util.List;

public interface RoutingAlgorithm {

    PathResult findShortestPath(String source, String destination);

    class PathResult {
        public final int distance;
        public final List<String> path;

        public PathResult(int distance, List<String> path) {
            this.distance = distance;
            this.path = path;
        }
    }
}
