package Code.backend;

import java.util.*;

public class AStarRouter implements RoutingAlgorithm {

    private static class QueueNode {
        String vertex;
        double estimatedTotalCost;

        QueueNode(String vertex, double estimatedTotalCost) {
            this.vertex = vertex;
            this.estimatedTotalCost = estimatedTotalCost;
        }
    }

    @Override
    public PathResult findShortestPath(String source, String destination) {

        // Validate source and destination
        if (!CampusGraph.graph.containsKey(source) ||
                !CampusGraph.graph.containsKey(destination)) {
            return null;
        }

        // Handle same source and destination
        if (source.equals(destination)) {
            return new PathResult(0, List.of(source));
        }

        // Store actual distances from source
        Map<String, Integer> gScore = new HashMap<>();

        // Store parent vertices for path reconstruction
        Map<String, String> parents = new HashMap<>();

        // Track processed vertices
        Set<String> visited = new HashSet<>();

        // Priority queue ordered by estimated total cost
        PriorityQueue<QueueNode> openSet =
                new PriorityQueue<>(
                        Comparator.comparingDouble(node -> node.estimatedTotalCost)
                );

        // Initialize starting vertex
        gScore.put(source, 0);

        openSet.add(new QueueNode(
                source,
                CampusCoordinates.estimateDistance(source, destination)
        ));

// A* search loop
        while (!openSet.isEmpty()) {

            QueueNode currentNode = openSet.poll();
            String current = currentNode.vertex;

            if (visited.contains(current)) {
                continue;
            }

            if (current.equals(destination)) {
                break;
            }

            visited.add(current);

            for (CampusGraph.Edge edge : CampusGraph.graph.get(current)) {

                String neighbour = edge.destination;

                // Entrances cannot be intermediate vertices
                if (neighbour.startsWith("E") &&
                        !neighbour.equals(destination)) {
                    continue;
                }

                if (visited.contains(neighbour)) {
                    continue;
                }

                int tentativeGScore =
                        gScore.get(current) + edge.distance;

                if (tentativeGScore < gScore.getOrDefault(
                        neighbour, Integer.MAX_VALUE)) {

                    gScore.put(neighbour, tentativeGScore);
                    parents.put(neighbour, current);

                    double estimatedTotalCost =
                            tentativeGScore +
                                    CampusCoordinates.estimateDistance(
                                            neighbour, destination
                                    );

                    openSet.add(new QueueNode(
                            neighbour,
                            estimatedTotalCost
                    ));
                }
            }
        }

        // Check whether destination was reachable
        if (!gScore.containsKey(destination)) {
            return null;
        }

        // Reconstruct path using parent vertices
        LinkedList<String> path = new LinkedList<>();

        String current = destination;

        while (current != null) {

            path.addFirst(current);

            if (current.equals(source)) {
                break;
            }

            current = parents.get(current);
        }

        // Verify path starts at source
        if (!path.getFirst().equals(source)) {
            return null;
        }

        return new PathResult(
                gScore.get(destination),
                path
        );
    }
}
