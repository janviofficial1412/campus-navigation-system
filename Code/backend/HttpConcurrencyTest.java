package Code.backend;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.concurrent.*;

public class HttpConcurrencyTest {
    public static void main(String[] args) throws Exception {

        HttpClient client = HttpClient.newHttpClient();

        ExecutorService executor = Executors.newFixedThreadPool(10);

        String[] urls = {
                "http://localhost:8080/route?source=Library&destination=Main%20Building%20%28Block%200%29",

                "http://localhost:8080/route?source=Library&destination=Canteen",

                "http://localhost:8080/route?source=Girls%20Hostel&destination=Library"
        };

        int totalRequests = 30;

        CountDownLatch latch = new CountDownLatch(totalRequests);

        int[] passed = {0};
        int[] failed = {0};

        for (int i = 0; i < totalRequests; i++) {

            String url = urls[i % urls.length];

            executor.submit(() -> {

                try {
                    HttpRequest request = HttpRequest.newBuilder()
                            .uri(URI.create(url))
                            .GET()
                            .build();

                    HttpResponse<String> response = client.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

                    if (response.statusCode() == 200 &&
                            response.body().contains("\"distance\"")) {

                        synchronized (passed) {
                            passed[0]++;
                        }

                    } else {
                        synchronized (failed) {
                            failed[0]++;
                        }

                        System.out.println("HTTP Status: " + response.statusCode());
                        System.out.println("Response: " + response.body());
                    }

                } catch (Exception e) {
                    synchronized (failed) {
                        failed[0]++;
                    }
                    System.out.println("Request failed: " + e.getMessage());

                } finally {
                    latch.countDown();
                }
            });
        }

        latch.await();
        executor.shutdown();

        System.out.println("\n========== HTTP CONCURRENCY TEST ==========");
        System.out.println("Total requests: " + totalRequests);
        System.out.println("Passed: " + passed[0]);
        System.out.println("Failed: " + failed[0]);

        if (failed[0] == 0) {
            System.out.println("HTTP CONCURRENCY TEST PASSED");
        }
    }
}
