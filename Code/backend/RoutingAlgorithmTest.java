package Code.backend;

import java.util.List;

public class RoutingAlgorithmTest {

    public static void main(String[] args) {

        RoutingAlgorithm[] algorithms = {
                new DijkstraRouter(),
                new FloydWarshallRouter(),
                new AStarRouter()
        };

        String[] algorithmNames = {
                "Dijkstra",
                "Floyd-Warshall",
                "A*"
        };

        String[][] testCases = {
                {"E3", "E4", "86"},
                {"E3", "E7", "79"},
                {"J11", "E4", "136"},
                {"E3", "E3", "0"}
        };

        int totalPassed = 0;
        int totalFailed = 0;

        for (int i = 0; i < algorithms.length; i++) {

            System.out.println("\nTesting " + algorithmNames[i]);

            for (String[] testCase : testCases) {

                RoutingAlgorithm.PathResult result =
                        algorithms[i].findShortestPath(
                                testCase[0],
                                testCase[1]
                        );

                boolean passed = result != null &&
                        result.distance == Integer.parseInt(testCase[2]);

                if (passed) {
                    totalPassed++;
                    System.out.println("PASS: " +
                            testCase[0] + " -> " + testCase[1]);
                } else {
                    totalFailed++;
                    System.out.println("FAIL: " +
                            testCase[0] + " -> " + testCase[1]);
                }
            }
        }

        testAllPairs();
        testAllPaths();
        testInvalidInputs();

        System.out.println("\n========== TEST SUMMARY ==========");
        System.out.println("Passed: " + totalPassed);
        System.out.println("Failed: " + totalFailed);
        System.out.println("Total: " + (totalPassed + totalFailed));
    }

    // Return all active vertices except removed junctions J9 and J10.
    private static List<String> getActiveVertices() {
        return CampusGraph.graph.keySet().stream()
                .filter(vertex -> !vertex.equals("J9") && !vertex.equals("J10"))
                .toList();
    }

    private static void testAllPairs() {

        RoutingAlgorithm dijkstra = new DijkstraRouter();
        RoutingAlgorithm floyd = new FloydWarshallRouter();
        RoutingAlgorithm astar = new AStarRouter();

        int passed = 0;
        int failed = 0;

        List<String> activeVertices = getActiveVertices();

        for (String source : activeVertices) {
            for (String destination : activeVertices) {

                RoutingAlgorithm.PathResult d =
                        dijkstra.findShortestPath(source, destination);

                RoutingAlgorithm.PathResult f =
                        floyd.findShortestPath(source, destination);

                RoutingAlgorithm.PathResult a =
                        astar.findShortestPath(source, destination);

                boolean sameResult =
                        (d == null && f == null && a == null) ||
                                (d != null && f != null && a != null &&
                                        d.distance == f.distance &&
                                        d.distance == a.distance);

                if (sameResult) {
                    passed++;
                } else {
                    failed++;
                    System.out.println("MISMATCH: " +
                            source + " -> " + destination);
                }
            }
        }

        System.out.println("\n========== ALL-PAIRS TEST ==========");
        System.out.println("Passed: " + passed);
        System.out.println("Failed: " + failed);
    }

    private static boolean isValidPath(
            RoutingAlgorithm.PathResult result,
            String source,
            String destination) {

        if (result == null || result.path == null ||
                result.path.isEmpty()) {
            return false;
        }

        List<String> path = result.path;

        if (!path.get(0).equals(source) ||
                !path.get(path.size() - 1).equals(destination)) {
            return false;
        }

        int totalDistance = 0;

        for (int i = 0; i < path.size(); i++) {

            String vertex = path.get(i);

            // Entrances cannot be intermediate vertices.
            if (vertex.startsWith("E") &&
                    i != 0 && i != path.size() - 1) {
                return false;
            }

            if (i < path.size() - 1) {

                String next = path.get(i + 1);
                boolean connected = false;

                for (CampusGraph.Edge edge :
                        CampusGraph.graph.getOrDefault(vertex, List.of())) {

                    if (edge.destination.equals(next)) {
                        totalDistance += edge.distance;
                        connected = true;
                        break;
                    }
                }

                if (!connected) {
                    return false;
                }
            }
        }

        return totalDistance == result.distance;
    }

    private static void testAllPaths() {

        RoutingAlgorithm[] algorithms = {
                new DijkstraRouter(),
                new FloydWarshallRouter(),
                new AStarRouter()
        };

        String[] names = {
                "Dijkstra",
                "Floyd-Warshall",
                "A*"
        };

        List<String> activeVertices = getActiveVertices();

        for (int i = 0; i < algorithms.length; i++) {

            int passed = 0;
            int failed = 0;

            for (String source : activeVertices) {
                for (String destination : activeVertices) {

                    RoutingAlgorithm.PathResult result =
                            algorithms[i].findShortestPath(source, destination);

                    if (isValidPath(result, source, destination)) {
                        passed++;
                    } else {
                        failed++;
                        System.out.println("INVALID PATH: " +
                                names[i] + " | " + source + " -> " + destination);
                    }
                }
            }

            System.out.println("\n" + names[i] + " Path Validation");
            System.out.println("Passed: " + passed);
            System.out.println("Failed: " + failed);
        }
    }

    private static void testInvalidInputs() {

        RoutingAlgorithm[] algorithms = {
                new DijkstraRouter(),
                new FloydWarshallRouter(),
                new AStarRouter()
        };

        String[][] cases = {
                {"INVALID", "E4"},
                {"E3", "INVALID"},
                {"INVALID", "INVALID"},
                {null, "E4"},
                {"E3", null}
        };

        int passed = 0;
        int failed = 0;

        for (RoutingAlgorithm algorithm : algorithms) {

            for (String[] testCase : cases) {

                try {
                    RoutingAlgorithm.PathResult result =
                            algorithm.findShortestPath(
                                    testCase[0], testCase[1]);

                    if (result == null) {
                        passed++;
                    } else {
                        failed++;
                    }

                } catch (Exception e) {
                    failed++;
                    System.out.println("Exception: " + e.getMessage());
                }
            }
        }

        System.out.println("\n========== INVALID INPUT TEST ==========");
        System.out.println("Passed: " + passed);
        System.out.println("Failed: " + failed);
    }
}
