# Campus Navigation System

A web-based campus navigation application developed for **L.D. College of Engineering (LDCE), Ahmedabad**. It provides an interactive map, intelligent route calculation and GPS-based navigation to help users navigate buildings, facilities and walking paths across the campus.

## Live Application

**Frontend:** https://campus-navigation-frontend.onrender.com/

**Backend API:** https://campus-navigation-system-xm1q.onrender.com/

---

## Features

- **Interactive Campus Map:** Explore the campus through an interactive map with 3D building visualization.
- **Location Search:** Select campus buildings, facilities and entrances as starting points or destinations.
- **Shortest-Path Routing:** Calculate walking routes using a weighted campus graph.
- **Multiple Routing Algorithms:** Implementations of Dijkstra's, A* and Floyd–Warshall algorithms.
- **GPS Navigation:** Navigate using the device's current geographical location.
- **Turn-by-Turn Directions:** Receive navigation instructions while following a route.
- **Automatic Rerouting:** Recalculate routes when the user moves away from the planned path.
- **Navigation Progress:** Track travelled distance, remaining distance and arrival status.
- **Theme Support:** Custom light and dark map themes.
- **Responsive Design:** Interface adapted for desktop and mobile devices.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend Framework | Angular 22 |
| Programming Language | TypeScript |
| Map Rendering | MapLibre GL JS |
| Map Data and Tiles | OpenFreeMap |
| Styling | HTML5, SCSS |
| Reactive Programming | RxJS |
| Backend Language | Java |
| Backend HTTP Server | Java `HttpServer` |
| Routing | Dijkstra, A*, Floyd–Warshall |
| Graph Representation | Weighted Graph, Adjacency List |
| Testing | JUnit, Java HTTP Concurrency Tests, Angular Tests |
| Version Control | Git, GitHub |
| Deployment | Render |

---

## System Architecture

The application follows a client-server architecture in which the Angular frontend communicates with the Java backend through HTTP requests.

```text
                       USER
                         |
                         v
                 ANGULAR FRONTEND
                         |
              +----------+----------+
              |                     |
         MAP INTERFACE         NAVIGATION UI
              |                     |
              +----------+----------+
                         |
                    MAPLIBRE GL
                         |
                         |
                    HTTP REQUESTS
                         |
                         v
                   JAVA BACKEND
                         |
                    RouteService
                         |
                  Routing Algorithm
                         |
             +-----------+-----------+
             |           |           |
          Dijkstra       A*     Floyd-Warshall
             |           |           |
             +-----------+-----------+
                         |
                    CampusGraph
                         |
                   Route Response
                         |
                         v
                  ANGULAR FRONTEND
                         |
                  DISPLAY ROUTE
```

### Frontend Architecture

The frontend is built using Angular and follows a service-oriented structure.

Responsibilities include:

- Rendering and managing the interactive MapLibre map.
- Managing campus locations, entrances and graph-related data.
- Handling route selection and API communication.
- Managing GPS location updates.
- Tracking navigation progress.
- Generating turn-by-turn navigation instructions.
- Handling off-route detection and rerouting.
- Managing map themes and visual elements.

Core functionality is separated into dedicated services to keep map rendering, routing, GPS tracking and navigation logic independent.

### Backend Architecture

The backend is implemented in Java using the built-in HTTP server.

Its responsibilities include:

- Maintaining the campus graph.
- Managing nodes, entrances and weighted connections.
- Processing route calculation requests.
- Executing graph-routing algorithms.
- Processing rerouting requests.
- Returning route information to the frontend.

---

## Routing Algorithms

The campus is represented as a weighted graph, where vertices represent campus junctions and building entrances, while edges represent walkable connections.

Three shortest-path algorithms are implemented in the backend.

### 1. Dijkstra's Algorithm

Calculates the shortest path from a source node to other reachable nodes in a graph with non-negative edge weights.

- Uses a priority queue for efficient node selection.
- Suitable for weighted campus routing.
- Time complexity with an adjacency list and binary heap: `O((V + E) log V)`.

### 2. A* Search Algorithm

Uses a heuristic function to guide the search towards the destination.

It evaluates nodes using:

`f(n) = g(n) + h(n)`

Where:

- `g(n)` represents the actual cost from the source.
- `h(n)` represents the estimated cost to the destination.
- `f(n)` represents the combined estimated cost.

### 3. Floyd–Warshall Algorithm

Calculates shortest paths between all pairs of vertices using dynamic programming.

- Useful for all-pairs shortest-path calculations.
- Time complexity: `O(V³)`.
- Space complexity: `O(V²)`.

---

## GPS and Navigation Workflow

The navigation system combines route calculation with browser geolocation.

1. The user selects a destination.
2. The application obtains the current GPS position when GPS navigation is selected.
3. An initial route is calculated.
4. The route is displayed on the campus map.
5. GPS updates track the user's movement.
6. Navigation progress and remaining distance are updated.
7. Turn-by-turn instructions guide the user.
8. Off-route detection identifies deviations from the planned route.
9. The rerouting service requests an updated route when its configured conditions are met.

The application uses dedicated services for GPS tracking, navigation progress, rerouting and navigation feedback.

---

## API Reference

The frontend communicates with the backend through the following HTTP endpoints.

### Calculate Route

```http
GET /route?source={source}&destination={destination}
```

Calculates a route between two campus nodes.

**Example:**

```http
GET /route?source=E23&destination=E4
```

### Reroute

```http
GET /reroute?junction={junction}&destination={destination}
```

Calculates an updated route from a junction to the destination.

**Example:**

```http
GET /reroute?junction=J17&destination=E4
```

---

## Project Structure

```text
Campus Navigation System/
│
├── Code/
│   │
│   ├── backend/
│   │   ├── AStarRouter.java
│   │   ├── DijkstraRouter.java
│   │   ├── FloydWarshallRouter.java
│   │   ├── CampusGraph.java
│   │   ├── CampusCoordinates.java
│   │   ├── CampusServer.java
│   │   ├── RouteFinder.java
│   │   ├── RouteService.java
│   │   └── HttpConcurrencyTest.java
│   │
│   └── frontend/
│       └── src/
│           └── app/
│               ├── core/
│               │   ├── data/
│               │   ├── models/
│               │   └── services/
│               │
│               └── features/
│                   └── map/
│                       └── campus-map/
│
├── Screenshots/
├── README.md
└── .gitignore
```

---

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Git
- Node.js
- npm
- Java Development Kit (JDK)

### 1. Clone the Repository

```bash
git clone https://github.com/janviofficial1412/campus-navigation-system.git

cd campus-navigation-system
```

### 2. Run the Backend

Navigate to the backend directory:

```bash
cd Code/backend
```

Start the Java backend using the configured application entry point.

The default backend port is `8080`. The server also supports configuration through the `PORT` environment variable.

### 3. Run the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd Code/frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

The frontend will be available at:

```text
http://localhost:4200
```

Ensure the frontend API configuration points to the backend instance being used.

---

## Testing

Testing covers routing correctness, backend HTTP behaviour and frontend functionality.

### Backend

The backend test suite includes:

- All-pairs routing validation.
- Dijkstra route validation.
- HTTP concurrency testing.

### Frontend

Run the Angular test suite:

```bash
npm test
```

Generate a production build:

```bash
npm run build
```

---

## Deployment

The application is deployed using Render.

- The Angular frontend is hosted separately.
- The Java backend is hosted as an independent service.
- The frontend communicates with the deployed backend through its configured API base URL.

---

## Future Enhancements

- Expanded campus location coverage.
- Improved GPS accuracy and positioning.
- Accessibility-aware route calculation.
- Additional navigation and map features.
- Improved offline navigation support.
- Expanded automated integration and end-to-end testing.

---

## Author

**Janvi**  
Computer Engineering  
L.D. College of Engineering, Ahmedabad

GitHub: [@janviofficial1412](https://github.com/janviofficial1412)

---

<p align="center">
  <sub>Developed as a campus navigation project for L.D. College of Engineering.</sub>
</p>
