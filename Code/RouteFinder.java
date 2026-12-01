package Code;

import java.util.*;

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

    // Dijkstra's shortest path algorithm
    static void dijkstra(String source, String destination) {

        Map<String, Integer> dist = new HashMap<>();
        Map<String, String> parent = new HashMap<>();

        PriorityQueue<CampusGraph.Node> pq =
                new PriorityQueue<>((a, b) -> a.distance - b.distance);

        // Initialize distances
        for (String junction : CampusGraph.graph.keySet()) {
            dist.put(junction, Integer.MAX_VALUE);
        }

        dist.put(source, 0);
        pq.add(new CampusGraph.Node(source, 0));

        while (!pq.isEmpty()) {

            CampusGraph.Node current = pq.poll();
            String u = current.junction;

            if (current.distance > dist.get(u)) {
                continue;
            }

            if (u.equals(destination)) {
                break;
            }

            for (CampusGraph.Edge edge : CampusGraph.graph.get(u)) {

                String v = edge.destination;
                int newDistance = dist.get(u) + edge.distance;

                if (newDistance < dist.get(v)) {

                    dist.put(v, newDistance);
                    parent.put(v, u);

                    pq.add(new CampusGraph.Node(v, newDistance));
                }
            }
        }

        // Check destination
        if (dist.get(destination) == Integer.MAX_VALUE) {
            System.out.println("No route available!");
            return;
        }

        // Reconstruct shortest path
        List<String> path = new ArrayList<>();

        String current = destination;

        while (current != null) {
            path.add(current);
            current = parent.get(current);
        }

        Collections.reverse(path);

        System.out.println("\nShortest Route: " + String.join(" -> ", path));
        System.out.println("Total Distance: " + dist.get(destination) + " m");
    }

    // Find the shortest route between two locations
    static RouteResult findRoute(String source, String destination) {

        if (!CampusGraph.locations.containsKey(source) ||
                !CampusGraph.locations.containsKey(destination)) {

            System.out.println("Invalid location!");
            return null;
        }

        List<String> startJunctions = CampusGraph.locations.get(source);
        List<String> endJunctions = CampusGraph.locations.get(destination);

        int shortestDistance = Integer.MAX_VALUE;
        String bestStart = "";
        String bestEnd = "";
        List<String> bestPath = new ArrayList<>();

        for (String start : startJunctions) {
            for (String end : endJunctions) {

                Map<String, Integer> dist = new HashMap<>();
                Map<String, String> parent = new HashMap<>();

                PriorityQueue<CampusGraph.Node> pq =
                        new PriorityQueue<>((a, b) ->
                                Integer.compare(a.distance, b.distance));

                for (String junction : CampusGraph.graph.keySet()) {
                    dist.put(junction, Integer.MAX_VALUE);
                }

                dist.put(start, 0);
                pq.add(new CampusGraph.Node(start, 0));

                while (!pq.isEmpty()) {

                    CampusGraph.Node current = pq.poll();
                    String u = current.junction;

                    if (current.distance > dist.get(u)) {
                        continue;
                    }

                    // Building entrances cannot be used as intermediate points
                    if (u.startsWith("E") && !u.equals(start)) {
                        continue;
                    }

                    // Stop expanding once the destination is reached
                    if (u.equals(end)) {
                        break;
                    }

                    for (CampusGraph.Edge edge : CampusGraph.graph.get(u)) {

                        String v = edge.destination;
                        int newDistance = dist.get(u) + edge.distance;

                        if (newDistance < dist.get(v)) {
                            dist.put(v, newDistance);
                            parent.put(v, u);
                            pq.add(new CampusGraph.Node(v, newDistance));
                        }
                    }
                }

                if (dist.get(end) < shortestDistance) {

                    shortestDistance = dist.get(end);
                    bestStart = start;
                    bestEnd = end;

                    List<String> path = new ArrayList<>();
                    String current = end;

                    while (current != null) {
                        path.add(current);
                        current = parent.get(current);
                    }

                    Collections.reverse(path);
                    bestPath = path;
                }
            }
        }

        if (shortestDistance == Integer.MAX_VALUE) {
            System.out.println("No route available!");
            return null;
        }

        System.out.println("\nFrom: " + source);
        System.out.println("To: " + destination);
        System.out.println("Starting Junction: " + bestStart);
        System.out.println("Destination Junction: " + bestEnd);
        System.out.println("Shortest Distance: " + shortestDistance + " m");
        System.out.println("Shortest Route: " + String.join(" -> ", bestPath));

        return new RouteResult(
                shortestDistance,
                bestStart,
                bestEnd,
                bestPath
        );
    }

    // Find the shortest route from a current junction to a destination
    static RouteResult findReroute(String currentJunction, String destination) {

        if (!CampusGraph.graph.containsKey(currentJunction) ||
                !CampusGraph.locations.containsKey(destination)) {
            return null;
        }

        List<String> endJunctions = CampusGraph.locations.get(destination);

        int shortestDistance = Integer.MAX_VALUE;
        String bestEnd = "";
        List<String> bestPath = new ArrayList<>();

        for (String end : endJunctions) {

            Map<String, Integer> dist = new HashMap<>();
            Map<String, String> parent = new HashMap<>();

            PriorityQueue<CampusGraph.Node> pq =
                    new PriorityQueue<>((a, b) ->
                            Integer.compare(a.distance, b.distance));

            for (String junction : CampusGraph.graph.keySet()) {
                dist.put(junction, Integer.MAX_VALUE);
            }

            dist.put(currentJunction, 0);
            pq.add(new CampusGraph.Node(currentJunction, 0));

            while (!pq.isEmpty()) {

                CampusGraph.Node current = pq.poll();
                String u = current.junction;

                if (current.distance > dist.get(u)) {
                    continue;
                }

                if (u.equals(end)) {
                    break;
                }

                // Building entrances cannot be used as intermediate points
                if (u.startsWith("E")) {
                    continue;
                }

                for (CampusGraph.Edge edge : CampusGraph.graph.get(u)) {

                    String v = edge.destination;
                    int newDistance = dist.get(u) + edge.distance;

                    if (newDistance < dist.get(v)) {
                        dist.put(v, newDistance);
                        parent.put(v, u);
                        pq.add(new CampusGraph.Node(v, newDistance));
                    }
                }
            }

            if (dist.get(end) < shortestDistance) {

                shortestDistance = dist.get(end);
                bestEnd = end;

                List<String> path = new ArrayList<>();
                String current = end;

                while (current != null) {
                    path.add(current);
                    current = parent.get(current);
                }

                Collections.reverse(path);
                bestPath = path;
            }
        }

        if (shortestDistance == Integer.MAX_VALUE) {
            return null;
        }

        return new RouteResult(
                shortestDistance,
                currentJunction,
                bestEnd,
                bestPath
        );
    }
}