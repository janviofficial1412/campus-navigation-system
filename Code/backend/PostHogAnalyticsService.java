package Code.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

public class PostHogAnalyticsService {

    private static final String API_KEY =
            System.getenv("POSTHOG_API_KEY");

    private static final String HOST =
            System.getenv().getOrDefault(
                    "POSTHOG_HOST",
                    "https://us.i.posthog.com"
            );

    private static final HttpClient HTTP_CLIENT =
            HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(15))
                    .build();

    private PostHogAnalyticsService() {
    }

    public static void trackRequest(
            String endpoint,
            int statusCode,
            long durationMs,
            String destination
    ) {

        if (API_KEY == null || API_KEY.isBlank()) {
            return;
        }

        Map<String, Object> properties = new LinkedHashMap<>();

        properties.put("endpoint", endpoint);
        properties.put("status_code", statusCode);
        properties.put("duration_ms", durationMs);
        properties.put("success", statusCode >= 200 && statusCode < 300);

        if (destination != null && !destination.isBlank()) {
            properties.put("destination", destination);
        }

        capture("api_request", properties);

        if ("/route".equals(endpoint)
                && statusCode == 200) {

            capture("route_calculated", properties);
        }

        if ("/reroute".equals(endpoint)) {
            capture("reroute_requested", properties);
        }
    }

    private static void capture(
            String eventName,
            Map<String, Object> properties
    ) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();

            payload.put("api_key", API_KEY);
            payload.put("event", eventName);
            payload.put("distinct_id", "campus-navigation-backend");
            payload.put("properties", properties);

            String json = toJson(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(HOST + "/i/v0/e/"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HTTP_CLIENT.sendAsync(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            ).thenAccept(response -> {
                System.out.println(
                        "PostHog [" + eventName + "] status: "
                                + response.statusCode()
                );

                if (response.statusCode() >= 400) {
                    System.err.println(
                            "PostHog rejected event: " + response.body()
                    );
                }
            }).exceptionally(error -> {
                System.err.println(
                        "PostHog request failed: " + error.getMessage()
                );
                return null;
            });

        } catch (Exception e) {
            System.err.println(
                    "PostHog event submission failed: " + e.getMessage()
            );
        }
    }

    private static String toJson(Map<String, Object> map) {

        StringBuilder json = new StringBuilder("{");

        boolean first = true;

        for (Map.Entry<String, Object> entry : map.entrySet()) {

            if (!first) {
                json.append(",");
            }

            first = false;

            json.append(quote(entry.getKey()));
            json.append(":");

            Object value = entry.getValue();

            if (value instanceof String) {
                json.append(quote((String) value));
            } else if (value instanceof Number
                    || value instanceof Boolean) {
                json.append(value);
            } else if (value instanceof Map<?, ?>) {
                json.append(toJson((Map<String, Object>) value));
            } else {
                json.append("null");
            }
        }

        json.append("}");

        return json.toString();
    }

    private static String quote(String value) {

        return "\""
                + value.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                + "\"";
    }
}