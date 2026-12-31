package Code.backend;

import java.util.*;

public class CampusGraph {

    // Represents a connection between two junctions
    public static class Edge {
        final String destination;
        final int distance;

        public Edge(String destination, int distance) {
            this.destination = destination;
            this.distance = distance;
        }
    }

    // Campus graph and building locations
    private static final Map<String, List<Edge>> GRAPH_DATA = new HashMap<>();
    private static final Map<String, List<String>> LOCATION_DATA = new HashMap<>();

    public static final Map<String, List<Edge>> graph =
            Collections.unmodifiableMap(GRAPH_DATA);

    public static final Map<String, List<String>> locations =
            Collections.unmodifiableMap(LOCATION_DATA);

    // Add a building or location
    private static void addLocation(String name, String... junctions) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Location name cannot be blank");
        }

        Objects.requireNonNull(junctions);

        if (junctions.length == 0) {
            throw new IllegalArgumentException(
                    "A location must have at least one entrance"
            );
        }

        List<String> entrances = List.copyOf(Arrays.asList(junctions));

        for (String entrance : entrances) {
            if (!GRAPH_DATA.containsKey(entrance)) {
                throw new IllegalArgumentException(
                        "Unknown entrance: " + entrance
                );
            }
        }

        if (LOCATION_DATA.putIfAbsent(name, entrances) != null) {
            throw new IllegalArgumentException("Duplicate location: " + name);
        }
    }

    // Add a junction
    private static void addJunction(String junction) {
        if (junction == null || junction.isBlank()) {
            throw new IllegalArgumentException("Invalid junction ID");
        }

        GRAPH_DATA.putIfAbsent(junction, new ArrayList<>());
    }

    // Add an undirected connection
    private static void addEdge(String u, String v, int distance) {

        if (u == null || u.isBlank() || v == null || v.isBlank()) {
            throw new IllegalArgumentException("Invalid vertex ID");
        }

        if (u.equals(v)) {
            throw new IllegalArgumentException("Self-connections are not allowed");
        }

        if (distance <= 0) {
            throw new IllegalArgumentException("Distance must be positive");
        }

        boolean duplicate = false;

        if (GRAPH_DATA.containsKey(u)) {
            duplicate = GRAPH_DATA.get(u).stream()
                    .anyMatch(edge -> edge.destination.equals(v));
        }

        if (!duplicate && GRAPH_DATA.containsKey(v)) {
            duplicate = GRAPH_DATA.get(v).stream()
                    .anyMatch(edge -> edge.destination.equals(u));
        }

        if (duplicate) {
            throw new IllegalArgumentException("Duplicate edge: " + u + " - " + v);
        }

        GRAPH_DATA.putIfAbsent(u, new ArrayList<>());
        GRAPH_DATA.putIfAbsent(v, new ArrayList<>());

        GRAPH_DATA.get(u).add(new Edge(v, distance));
        GRAPH_DATA.get(v).add(new Edge(u, distance));
    }

    private static void makeGraphReadOnly() {

        GRAPH_DATA.replaceAll((vertex, edges) -> List.copyOf(edges));
    }

    // Initialize the complete campus graph
    static {

        // Create 17 junctions
        for (int i = 1; i <= 17; i++) {
            addJunction("J" + i);
        }

        // Original connections
        addEdge("J1", "J2", 49);
        addEdge("J2", "J3", 118);
        addEdge("J3", "J4", 116);
        addEdge("J4", "J5", 77);
        addEdge("J5", "J8", 232);
        addEdge("J7", "J8", 100);
        addEdge("J7", "J11", 48);
        addEdge("J6", "J12", 42);
        addEdge("J11", "J12", 114);
        addEdge("J2", "J17", 202);
        addEdge("J17", "J6", 112);
        addEdge("E5", "J17", 119);

        // New connections
        addEdge("J6", "J15", 61);
        addEdge("J15", "J7", 58);
        addEdge("J13", "J16", 59);
        addEdge("J16", "J14", 58);
        addEdge("J15", "J16", 31);
        addEdge("J14", "J7", 40);
        addEdge("J13", "J6", 37);
        addEdge("J3", "J13", 189);
        addEdge("J4", "J14", 186);

        // Block 0 entrance connections
        addEdge("E1", "J11", 61);
        addEdge("E2", "J7", 25);
        addEdge("E2", "J15", 34);
        addEdge("E3", "J6", 22);
        addEdge("E4", "J12", 22);
        addEdge("E6", "J13", 33);
        addEdge("E7", "J17", 53);
        addEdge("E7", "J6", 57);
        addEdge("J2", "E8", 148);
        addEdge("J3", "E8", 100);

        // Block 3 – Civil Drawing Hall
        addEdge("E9", "J15", 14);
        addEdge("E9", "J16", 19);
        addEdge("E10", "J6", 21);
        addEdge("E10", "J13", 18);
        addEdge("E11", "J7", 18);
        addEdge("E11", "J14", 25);
        addEdge("E12", "J15", 23);
        addEdge("E12", "J16", 29);
        addEdge("E13", "J16", 29);
        addEdge("E14", "J7", 25);
        addEdge("E14", "J14", 26);

        addEdge("E15", "J14", 87);
        addEdge("E15", "J4", 108);

        addEdge("J5", "E16", 130);
        addEdge("J8", "E16", 174);

        addEdge("E17", "J8", 13);

        addEdge("J5", "E18", 35);
        addEdge("J4", "E18", 110);

        addEdge("J5", "E19", 70);
        addEdge("J8", "E19", 180);

        addEdge("J5", "E20", 69);
        addEdge("J8", "E20", 272);

        addEdge("J8", "E21", 124);
        addEdge("J5", "E21", 131);

        addEdge("J8", "E22", 169);
        addEdge("J5", "E22", 151);

        addEdge("J5", "E23", 172);

        addEdge("J11", "E24", 60);
        addEdge("J12", "E24", 58);

        addEdge("J4", "E25", 86);
        addEdge("J14", "E25", 159);

        addEdge("J4", "E26", 49);
        addEdge("J3", "E26", 96);

        addEdge("J3", "E28", 19);

        addEdge("J3", "E29", 90);
        addEdge("J4", "E29", 58);

        addEdge("J4", "E30", 53);
        addEdge("J5", "E30", 58);

        addEdge("J3", "E31", 69);
        addEdge("J4", "E31", 118);

        addEdge("J17", "E32", 76);
        addEdge("J2", "E32", 121);

        // Block 12 – New Chemical Department
        addEdge("E34", "J5", 118);
        addEdge("E34", "J8", 356);
        addEdge("E34", "E23", 96);

        // Block 13 – New Computer/AI-ML Department
        addEdge("E35", "J5", 82);
        addEdge("E35", "J8", 163);
        addEdge("E35", "E21", 45);

        addEdge("E16", "E35", 53); // Block 6 Mechanical → Block 13 New Computer

        // Direct entrance-to-entrance connections
        addEdge("E26", "E29", 34); // Canteen → Hostel B
        addEdge("E24", "E33", 10); // Civil Lawn → Main Building
        addEdge("E33", "J12", 61); // Main Building → Junction 12
        addEdge("E33", "J11", 55); // Main Building → Junction 11
        addEdge("E36" , "J11" , 88);
        addEdge("E37" , "J2" , 60);

        // Building and location mappings
        addLocation("Main Building (Block 0)", "E1", "E2", "E3", "E33");
        addLocation("Library", "E4");
        addLocation("Admission Cell", "E5");
        addLocation("Block 2 – Computer/Civil/Electrical", "E6", "E7", "E8");
        addLocation("Block 3 – Civil Drawing Hall", "E9", "E10");
        addLocation("Block 4 – Mechanical Drawing Hall", "E11", "E12");
        addLocation("Block 5 – Students Store / Workshop", "E13");
        addLocation("Block 6 – Mechanical Engineering", "E14", "E15", "E16");
        addLocation("Block 7 – Chemical Engineering", "E17");
        addLocation("Block 8 – Textile Technology", "E18", "E19");
        addLocation("Block 9 – EC Engineering", "E20");
        addLocation("Block 10 – Annexe", "E21", "E22");
        addLocation("Block 12 – New Chemical Department", "E34");
        addLocation("Block 13 – New Computer/AI-ML Department", "E35");
        addLocation("Tennis Court", "E31");
        addLocation("Canteen", "E25", "E26");
        addLocation("Girls Hostel", "E23");
        addLocation("Civil Lawn", "E24");
        addLocation("Cricket Ground", "J7", "J8", "J11");
        addLocation("Hostel A", "E28");
        addLocation("Hostel B", "E29");
        addLocation("Hostel C", "E30");
        addLocation("Main Gate", "E36");
        addLocation("Hostel Gate" , "E37");

        makeGraphReadOnly();
    }
}
