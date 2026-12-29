package Code.backend;

import com.sun.net.httpserver.HttpServer;

import java.util.concurrent.Executors;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.io.OutputStream;
import java.io.IOException;
import java.util.*;

public class CampusServer {

    // Start the HTTP server
    public static void startServer() throws IOException {

        int port = Integer.parseInt(
                System.getenv().getOrDefault("PORT", "8080")
        );

        HttpServer server = HttpServer.create(
                new InetSocketAddress("0.0.0.0", port), 0
        );

        // Health check endpoint
        server.createContext("/health", exchange -> {

            if (!exchange.getRequestMethod().equals("GET")
                    && !exchange.getRequestMethod().equals("HEAD")) {
                exchange.getResponseHeaders().set("Allow", "GET");
                exchange.sendResponseHeaders(405, -1);
                exchange.close();
                return;
            }

            String response = "{\"status\":\"UP\"}";
            byte[] bytes = response.getBytes(StandardCharsets.UTF_8);

            exchange.getResponseHeaders().set(
                    "Content-Type", "application/json; charset=UTF-8"
            );

            if (exchange.getRequestMethod().equals("HEAD")) {
                exchange.sendResponseHeaders(200, -1);
                exchange.close();
                return;
            }

            exchange.sendResponseHeaders(200, bytes.length);

            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        // Route endpoint
        server.createContext("/route", new AnalyticsHttpHandler("/route", exchange -> {

            // Allow frontend requests
            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Origin", "*"
            );
            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Methods", "GET, OPTIONS"
            );
            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Headers", "Content-Type"
            );

            String method = exchange.getRequestMethod();

            if (method.equals("OPTIONS")) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!method.equals("GET")) {
                exchange.getResponseHeaders().set("Allow", "GET, OPTIONS");
                exchange.sendResponseHeaders(405, -1);
                return;
            }


            try {
                String query = exchange.getRequestURI().getRawQuery();

                Map<String, String> params = new HashMap<>();

                if (query != null) {
                    for (String pair : query.split("&")) {
                        String[] parts = pair.split("=", 2);

                        if (parts.length == 2) {
                            params.put(
                                    URLDecoder.decode(parts[0], StandardCharsets.UTF_8),
                                    URLDecoder.decode(parts[1], StandardCharsets.UTF_8)
                            );
                        }
                    }
                }

                String source = params.get("source");
                String destination = params.get("destination");

                if (source == null || source.isBlank() ||
                        destination == null || destination.isBlank()) {

                    String error = "{\"error\":\"Source and destination are required\"}";
                    byte[] bytes = error.getBytes(StandardCharsets.UTF_8);

                    exchange.getResponseHeaders().set(
                            "Content-Type", "application/json; charset=UTF-8"
                    );

                    exchange.sendResponseHeaders(400, bytes.length);

                    try (OutputStream os = exchange.getResponseBody()) {
                        os.write(bytes);
                    }

                    return;
                }

                RouteFinder.RouteResult result =
                        RouteFinder.findRoute(source, destination);

                String response;

                if (result == null) {
                    response = "{\"error\":\"No route available or invalid location\"}";
                } else {
                    response = "{"
                            + "\"distance\":" + result.distance + ","
                            + "\"start\":\"" + result.start + "\","
                            + "\"end\":\"" + result.end + "\","
                            + "\"path\":" + toJsonArray(result.path)
                            + "}";
                }

                exchange.getResponseHeaders().set(
                        "Content-Type", "application/json; charset=UTF-8"
                );

                byte[] bytes = response.getBytes(StandardCharsets.UTF_8);

                int statusCode = (result == null) ? 422 : 200;

                exchange.sendResponseHeaders(statusCode, bytes.length);

                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }

            } catch (Exception e) {
                e.printStackTrace();

                String error = "{\"error\":\"Server error\"}";
                byte[] bytes = error.getBytes(StandardCharsets.UTF_8);

                exchange.getResponseHeaders().set(
                        "Content-Type", "application/json; charset=UTF-8"
                );

                exchange.sendResponseHeaders(500, bytes.length);

                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }
        }));

        // Reroute endpoint
        server.createContext("/reroute", new AnalyticsHttpHandler("/reroute", exchange -> {

            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Origin", "*"
            );

            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Methods", "GET, OPTIONS"
            );

            exchange.getResponseHeaders().set(
                    "Access-Control-Allow-Headers", "Content-Type"
            );

            String method = exchange.getRequestMethod();

            if (method.equals("OPTIONS")) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!method.equals("GET")) {
                exchange.getResponseHeaders().set("Allow", "GET, OPTIONS");
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            try {
                String query = exchange.getRequestURI().getRawQuery();

                Map<String, String> params = new HashMap<>();

                if (query != null) {
                    for (String pair : query.split("&")) {
                        String[] parts = pair.split("=", 2);

                        if (parts.length == 2) {
                            params.put(
                                    URLDecoder.decode(parts[0], StandardCharsets.UTF_8),
                                    URLDecoder.decode(parts[1], StandardCharsets.UTF_8)
                            );
                        }
                    }
                }

                String junction = params.get("junction");
                String destination = params.get("destination");

                if (junction == null || junction.isBlank() ||
                        destination == null || destination.isBlank()) {

                    String error = "{\"error\":\"Junction and destination are required\"}";
                    byte[] bytes = error.getBytes(StandardCharsets.UTF_8);

                    exchange.getResponseHeaders().set(
                            "Content-Type", "application/json; charset=UTF-8"
                    );

                    exchange.sendResponseHeaders(400, bytes.length);

                    try (OutputStream os = exchange.getResponseBody()) {
                        os.write(bytes);
                    }

                    return;
                }

                RouteFinder.RouteResult result =
                        RouteFinder.findReroute(junction, destination);

                String response;

                if (result == null) {
                    response = "{\"error\":\"No reroute available\"}";
                } else {
                    response = "{"
                            + "\"distance\":" + result.distance + ","
                            + "\"start\":\"" + result.start + "\","
                            + "\"end\":\"" + result.end + "\","
                            + "\"path\":" + toJsonArray(result.path)
                            + "}";
                }

                exchange.getResponseHeaders().set(
                        "Content-Type", "application/json; charset=UTF-8"
                );

                byte[] bytes = response.getBytes(StandardCharsets.UTF_8);

                int statusCode = (result == null) ? 422 : 200;

                exchange.sendResponseHeaders(statusCode, bytes.length);

                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }

            } catch (Exception e) {
                e.printStackTrace();
                String error = "{\"error\":\"Server error\"}";
                byte[] bytes = error.getBytes(StandardCharsets.UTF_8);

                exchange.getResponseHeaders().set(
                        "Content-Type", "application/json; charset=UTF-8"
                );

                exchange.sendResponseHeaders(500, bytes.length);

                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }

        }));

        server.setExecutor(Executors.newFixedThreadPool(10));
        server.start();
    }



    // Convert route path into JSON array
    static String toJsonArray(List<String> path) {

        StringBuilder json = new StringBuilder("[");

        for (int i = 0; i < path.size(); i++) {
            if (i > 0) {
                json.append(",");
            }

            json.append("\"").append(path.get(i)).append("\"");
        }

        json.append("]");

        return json.toString();
    }
}