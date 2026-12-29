package Code.backend;

import java.util.Map;

public class CampusCoordinates {

    private static final Map<String, double[]> coordinates = Map.ofEntries(

            // Junctions
            Map.entry("J1", new double[]{23.032775, 72.549140}),
            Map.entry("J2", new double[]{23.032667, 72.548647}),
            Map.entry("J3", new double[]{23.032380, 72.547584}),
            Map.entry("J4", new double[]{23.032256, 72.546452}),
            Map.entry("J5", new double[]{23.032157, 72.545620}),
            Map.entry("J6", new double[]{23.034394, 72.547369}),
            Map.entry("J7", new double[]{23.034290, 72.546253}),
            Map.entry("J8", new double[]{23.034137, 72.545143}),
            Map.entry("J9", new double[]{23.035460, 72.547283}),
            Map.entry("J10", new double[]{23.035411, 72.546119}),
            Map.entry("J11", new double[]{23.0348201, 72.5461862}),
            Map.entry("J12", new double[]{23.0349612, 72.547343}),
            Map.entry("J13", new double[]{23.034063, 72.547369}),
            Map.entry("J14", new double[]{23.033925, 72.546302}),
            Map.entry("J15", new double[]{23.034320, 72.546833}),
            Map.entry("J16", new double[]{23.034004, 72.546876}),
            Map.entry("J17", new double[]{23.034486, 72.548476}),

            // Building entrances
            Map.entry("E1", new double[]{23.034652, 72.546802}),
            Map.entry("E2", new double[]{23.034366, 72.546506}),
            Map.entry("E3", new double[]{23.034440, 72.547144}),
            Map.entry("E4", new double[]{23.035069, 72.547520}),
            Map.entry("E5", new double[]{23.035020, 72.547956}),
            Map.entry("E6", new double[]{23.033845, 72.547542}),
            Map.entry("E7", new double[]{23.034359, 72.547930}),
            Map.entry("E8", new double[]{23.033043, 72.547918}),
            Map.entry("E9", new double[]{23.034184, 72.546931}),
            Map.entry("E10", new double[]{23.034218, 72.547289}),
            Map.entry("E11", new double[]{23.034129, 72.546351}),
            Map.entry("E12", new double[]{23.034169, 72.546726}),
            Map.entry("E13", new double[]{23.033699, 72.546909}),
            Map.entry("E14", new double[]{23.034084, 72.546180}),
            Map.entry("E15", new double[]{23.033176, 72.546286}),
            Map.entry("E16", new double[]{23.033062, 72.545557}),
            Map.entry("E17", new double[]{23.034065, 72.545048}),
            Map.entry("E18", new double[]{23.032475, 72.545648}),
            Map.entry("E19", new double[]{23.032593, 72.545504}),
            Map.entry("E20", new double[]{23.032100, 72.544935}),
            Map.entry("E21", new double[]{23.033082, 72.545165}),
            Map.entry("E22", new double[]{23.032964, 72.544865}),
            Map.entry("E23", new double[]{23.031013, 72.544667}),
            Map.entry("E24", new double[]{23.034756, 72.546726}),
            Map.entry("E25", new double[]{23.032662, 72.546663}),
            Map.entry("E26", new double[]{23.032455, 72.546728}),
            Map.entry("E28", new double[]{23.032164, 72.547646}),
            Map.entry("E29", new double[]{23.032075, 72.546874}),
            Map.entry("E30", new double[]{23.031996, 72.546072}),
            Map.entry("E31", new double[]{23.032674, 72.547211}),
            Map.entry("E32", new double[]{23.033716, 72.548512}),
            Map.entry("E33", new double[]{23.034732, 72.546819})
    );

    public static double[] get(String vertex) {
        return coordinates.get(vertex);
    }

    public static double estimateDistance(String source, String destination) {

        double[] start = get(source);
        double[] end = get(destination);

        if (start == null || end == null) {
            return 0;
        }

        final double EARTH_RADIUS = 6371000;
        final double SCALE_FACTOR = 0.65;

        double lat1 = Math.toRadians(start[0]);
        double lon1 = Math.toRadians(start[1]);

        double lat2 = Math.toRadians(end[0]);
        double lon2 = Math.toRadians(end[1]);

        double dLat = lat2 - lat1;
        double dLon = lon2 - lon1;

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1) * Math.cos(lat2)
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return EARTH_RADIUS * c * SCALE_FACTOR;
    }
}
