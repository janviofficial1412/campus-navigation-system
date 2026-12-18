package Code.backend;

import java.util.*;

public class DijkstraRouter implements RoutingAlgorithm {

    private static class QueueNode {
        String vertex;
        int distance;

        QueueNode(String vertex, int distance) {
            this.vertex = vertex;
            this.distance = distance;
        }
    }

    private static final int INF = Integer.MAX_VALUE;

    @Override
    public PathResult findShortestPath(String source, String destination) {

        if (!CampusGraph.graph.containsKey(source) ||
                !CampusGraph.graph.containsKey(destination)) {
            return null;
        }

        Map<String, Integer> distance = new HashMap<>();
        Map<String, String> parent = new HashMap<>();

        PriorityQueue<QueueNode> pq =
                new PriorityQueue<>((a, b) ->
                        Integer.compare(a.distance, b.distance));

        // Initialize distances
        for (String vertex : CampusGraph.graph.keySet()) {
            distance.put(vertex, INF);
        }

        distance.put(source, 0);
        pq.add(new QueueNode(source, 0));

        while (!pq.isEmpty()) {

            QueueNode current = pq.poll();
            String u = current.vertex;

            if (current.distance > distance.get(u)) {
                continue;
            }

            if (u.equals(destination)) {
                break;
            }

            // Building entrances cannot be intermediate vertices
            if (u.startsWith("E") && !u.equals(source)) {
                continue;
            }

            for (CampusGraph.Edge edge : CampusGraph.graph.get(u)) {

                String v = edge.destination;
                int newDistance = distance.get(u) + edge.distance;

                if (newDistance < distance.get(v)) {

                    distance.put(v, newDistance);
                    parent.put(v, u);

                    pq.add(new QueueNode(v, newDistance));
                }
            }
        }

        if (distance.get(destination) == INF) {
            return null;
        }

        // Reconstruct shortest path
        List<String> path = new ArrayList<>();
        String current = destination;

        while (current != null) {
            path.add(current);
            current = parent.get(current);
        }

        Collections.reverse(path);

        return new PathResult(distance.get(destination), path);
    }
}