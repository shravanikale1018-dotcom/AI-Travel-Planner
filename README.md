# Smart Travel Planner

A Java 25 and Spring Boot backend for a full-stack travel-planning application. This first checkpoint provides the application startup skeleton and a health endpoint.

## Requirements

- Java 25
- No separate Maven installation is needed; the Maven Wrapper is included.

## Run from IntelliJ IDEA

1. Open this project folder in IntelliJ IDEA and wait for Maven to import the project.
2. Open `src/main/java/com/smarttravelplanner/SmartTravelPlannerApplication.java`.
3. Click the run icon beside `main`.
4. Wait for the Spring Boot startup message indicating that the application started.

## Run from Windows PowerShell

From the project folder, run:

```powershell
.\mvnw.cmd spring-boot:run
```

The first run may take a few minutes while Maven downloads dependencies.

## Check that the application is running

Open this address in a browser or send a `GET` request with Postman:

```text
http://localhost:8080/api/health
```

Expected response:

```json
{"status":"UP"}
```

## Run the test

In PowerShell, run:

```powershell
.\mvnw.cmd test
```

The test confirms Spring can start the application context. Database and travel-planning features will be added in later tasks.