package Code;

import Code.CampusServer;

import java.io.IOException;

public class Main {

    public static void main(String[] args) throws IOException {

        // CampusGraph is initialized when the class is loaded.
        System.out.println("Campus graph initialized!");

        // Start HTTP server
        CampusServer.startServer();

        System.out.println("Campus Navigation Server started!");
        System.out.println("Open your frontend to find routes.");
    }
}