package Code.backend;

import java.util.*;

public class FloydWarshallRouter implements RoutingAlgorithm{

    private static final int INF = Integer.MAX_VALUE;

    private final List<String> vertices;
    private final Map<String, Integer> vertexIndex;

    private final int[][] distance;
    private final int[][] next;

    public FloydWarshallRouter() {

        // Get all vertices from the campus graph
        vertices = new ArrayList<>(CampusGraph.graph.keySet());

        Collections.sort(vertices);

        int size = vertices.size();

        vertexIndex = new HashMap<>();

        // Assign an index to every vertex
        for (int i = 0; i < size; i++) {
            vertexIndex.put(vertices.get(i), i);
        }

        distance = new int[size][size];
        next = new int[size][size];

        initializeMatrices();

        calculateShortestPaths();
    }

    // Initialize distance and next-hop matrices
    private void initializeMatrices() {

        int size = vertices.size();

        for (int i = 0; i < size; i++) {

            for (int j = 0; j < size; j++) {

                if (i == j) {
                    distance[i][j] = 0;
                } else {
                    distance[i][j] = INF;
                }

                next[i][j] = -1;
            }
        }

        // Add all direct edges from the campus graph
        for (String source : CampusGraph.graph.keySet()) {

            int sourceIndex = vertexIndex.get(source);

            for (CampusGraph.Edge edge : CampusGraph.graph.get(source)) {

                int destinationIndex = vertexIndex.get(edge.destination);

                if (edge.distance < distance[sourceIndex][destinationIndex]) {

                    distance[sourceIndex][destinationIndex] = edge.distance;

                    next[sourceIndex][destinationIndex] = destinationIndex;
                }
            }
        }
    }

    // Floyd-Warshall algorithm
    private void calculateShortestPaths() {

        int size = vertices.size();

        // Only junctions are allowed as intermediate vertices
        for (int k = 0; k < size; k++) {

            String intermediate = vertices.get(k);

            if (!intermediate.startsWith("J")) {
                continue;
            }

            for (int i = 0; i < size; i++) {

                if (distance[i][k] == INF) {
                    continue;
                }

                for (int j = 0; j < size; j++) {

                    if (distance[k][j] == INF) {
                        continue;
                    }

                    int newDistance = distance[i][k] + distance[k][j];

                    if (newDistance < distance[i][j]) {

                        distance[i][j] = newDistance;

                        next[i][j] = next[i][k];
                    }
                }
            }
        }
    }

    // Find the shortest path between two vertices
    @Override
    public PathResult findShortestPath(String source, String destination) {

        if (!vertexIndex.containsKey(source) ||
                !vertexIndex.containsKey(destination)) {
            return null;
        }

        int sourceIndex = vertexIndex.get(source);
        int destinationIndex = vertexIndex.get(destination);

        if (distance[sourceIndex][destinationIndex] == INF) {
            return null;
        }

        List<String> path = new ArrayList<>();

        int currentIndex = sourceIndex;

        path.add(vertices.get(currentIndex));

        // Reconstruct path using the next-hop matrix
        while (currentIndex != destinationIndex) {

            currentIndex = next[currentIndex][destinationIndex];

            if (currentIndex == -1) {
                return null;
            }

            path.add(vertices.get(currentIndex));

            // Safety check against invalid reconstruction
            if (path.size() > vertices.size()) {
                return null;
            }
        }

        return new PathResult(
                distance[sourceIndex][destinationIndex],
                path
        );
    }

}
