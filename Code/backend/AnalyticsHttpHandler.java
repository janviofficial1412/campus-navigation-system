package Code.backend;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

public class AnalyticsHttpHandler implements HttpHandler {

    private final String endpoint;
    private final HttpHandler delegate;

    public AnalyticsHttpHandler(String endpoint, HttpHandler delegate) {
        this.endpoint = endpoint;
        this.delegate = delegate;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {

        long startTime = System.nanoTime();
        int statusCode = 500;

        try {
            StatusTrackingExchange trackedExchange =
                    new StatusTrackingExchange(exchange);

            delegate.handle(trackedExchange);

            statusCode = trackedExchange.getStatusCode();

        } finally {

            long durationMs =
                    (System.nanoTime() - startTime) / 1_000_000;

            String destination = getDestination(exchange);

            PostHogAnalyticsService.trackRequest(
                    endpoint,
                    statusCode,
                    durationMs,
                    destination
            );
        }
    }

    private String getDestination(HttpExchange exchange) {

        String query = exchange.getRequestURI().getRawQuery();

        if (query == null) {
            return null;
        }

        for (String parameter : query.split("&")) {

            String[] parts = parameter.split("=", 2);

            if (parts.length == 2 && parts[0].equals("destination")) {
                return URLDecoder.decode(
                        parts[1],
                        StandardCharsets.UTF_8
                );
            }
        }

        return null;
    }

    private static class StatusTrackingExchange extends HttpExchange {

        private final HttpExchange delegate;
        private int statusCode = 500;

        StatusTrackingExchange(HttpExchange delegate) {
            this.delegate = delegate;
        }

        int getStatusCode() {
            return statusCode;
        }

        @Override
        public void sendResponseHeaders(int code, long length)
                throws IOException {
            statusCode = code;
            delegate.sendResponseHeaders(code, length);
        }

        @Override
        public com.sun.net.httpserver.Headers getRequestHeaders() {
            return delegate.getRequestHeaders();
        }

        @Override
        public com.sun.net.httpserver.Headers getResponseHeaders() {
            return delegate.getResponseHeaders();
        }

        @Override
        public java.net.URI getRequestURI() {
            return delegate.getRequestURI();
        }

        @Override
        public String getRequestMethod() {
            return delegate.getRequestMethod();
        }

        @Override
        public com.sun.net.httpserver.HttpContext getHttpContext() {
            return delegate.getHttpContext();
        }

        @Override
        public void close() {
            delegate.close();
        }

        @Override
        public java.io.InputStream getRequestBody() {
            return delegate.getRequestBody();
        }

        @Override
        public java.io.OutputStream getResponseBody() {
            return delegate.getResponseBody();
        }

        @Override
        public java.net.InetSocketAddress getRemoteAddress() {
            return delegate.getRemoteAddress();
        }

        @Override
        public int getResponseCode() {
            return delegate.getResponseCode();
        }

        @Override
        public java.net.InetSocketAddress getLocalAddress() {
            return delegate.getLocalAddress();
        }

        @Override
        public String getProtocol() {
            return delegate.getProtocol();
        }

        @Override
        public Object getAttribute(String name) {
            return delegate.getAttribute(name);
        }

        @Override
        public void setAttribute(String name, Object value) {
            delegate.setAttribute(name, value);
        }

        @Override
        public void setStreams(
                java.io.InputStream input,
                java.io.OutputStream output
        ) {
            delegate.setStreams(input, output);
        }

        @Override
        public com.sun.net.httpserver.HttpPrincipal getPrincipal() {
            return delegate.getPrincipal();
        }
    }
}