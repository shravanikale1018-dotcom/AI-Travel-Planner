package com.smarttravelplanner;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.smarttravelplanner.security.OtpCryptography;
import com.smarttravelplanner.service.OtpEmailService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class Phase2BackendTests {

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private OtpEmailService otpEmailService;

    @Autowired
    private OtpCryptography otpCryptography;

    private final AtomicReference<String> capturedOtp = new AtomicReference<>();

    @BeforeEach
    void mockOtpDelivery() {
        capturedOtp.set(null);
        doAnswer(invocation -> {
            capturedOtp.set(invocation.getArgument(1));
            return null;
        }).when(otpEmailService).sendOtp(anyString(), anyString(), anyLong());
    }

    @Test
    void phase2TablesAndTripColumnsExist() {
        Set<String> tripColumns = new HashSet<>(jdbcTemplate.query(
                "SELECT COLUMN_NAME FROM information_schema.columns "
                        + "WHERE table_schema = DATABASE() AND table_name = 'trip'",
                (rs, rowNum) -> rs.getString("COLUMN_NAME")));

        Assertions.assertTrue(tripColumns.containsAll(Set.of(
                "id", "origin", "destination", "start_date", "end_date",
                "budget", "currency", "number_of_travelers", "rooms",
                "preferences", "travel_style", "accommodation_preferences", "language", "user_id")));

        Integer tableCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() "
                        + "AND table_name IN ('trip_plan', 'agent_execution_log')",
                Integer.class);
        Assertions.assertEquals(2, tableCount);
    }

    @Test
    void anonymousAccessToPhase2EndpointsIsRejected() throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        for (String path : Set.of("/api/trips/1", "/api/plans", "/api/agent-logs")) {
            HttpResponse<String> response = client.send(
                    HttpRequest.newBuilder().uri(URI.create(baseUrl() + path)).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            Assertions.assertEquals(401, response.statusCode(), "Expected 401 for " + path);
        }
    }

    @Test
    void tripPlanAndAgentLogCrudValidationAndIsolationWork() throws Exception {
        String userAEmail = "p2-a-" + UUID.randomUUID() + "@example.com";
        String userBEmail = "p2-b-" + UUID.randomUUID() + "@example.com";
        Long tripId = null;
        Long planId = null;
        Long logId = null;

        try {
            AuthSession userA = signIn(userAEmail);
            AuthSession userB = signIn(userBEmail);

            // 1. Validation rejects blank destination and reversed dates
            HttpResponse<String> blankDest = postJson(userA, "/api/trips", """
                    {
                      "destination": "   ",
                      "startDate": "2027-06-01",
                      "endDate": "2027-06-04",
                      "budget": 15000,
                      "numberOfTravelers": 2
                    }
                    """);
            Assertions.assertEquals(400, blankDest.statusCode());

            HttpResponse<String> badDates = postJson(userA, "/api/trips", """
                    {
                      "destination": "Jaipur",
                      "startDate": "2027-06-10",
                      "endDate": "2027-06-05",
                      "budget": 15000,
                      "numberOfTravelers": 2
                    }
                    """);
            Assertions.assertEquals(400, badDates.statusCode());

            // 2. Create Trip for User A
            HttpResponse<String> createdTrip = postJson(userA, "/api/trips", """
                    {
                      "origin": "Pune",
                      "destination": "Jaipur",
                      "startDate": "2027-06-01",
                      "endDate": "2027-06-04",
                      "budget": 28000,
                      "currency": "inr",
                      "numberOfTravelers": 2,
                      "rooms": 1,
                      "preferences": "Forts and local food",
                      "travelStyle": "balanced",
                      "accommodationPreferences": "Heritage boutique stay",
                      "language": "English"
                    }
                    """);
            Assertions.assertEquals(201, createdTrip.statusCode());
            tripId = extractId(createdTrip.body());
            Assertions.assertTrue(createdTrip.body().contains("\"origin\":\"Pune\""));
            Assertions.assertTrue(createdTrip.body().contains("\"currency\":\"INR\""));

            // 3. Get & Update Trip by User A
            HttpResponse<String> fetchedTrip = get(userA, "/api/trips/" + tripId);
            Assertions.assertEquals(200, fetchedTrip.statusCode());
            Assertions.assertTrue(fetchedTrip.body().contains("Jaipur"));

            HttpResponse<String> updatedTrip = putJson(userA, "/api/trips/" + tripId, """
                    {
                      "origin": "Mumbai",
                      "destination": "Udaipur",
                      "startDate": "2027-06-02",
                      "endDate": "2027-06-06",
                      "budget": 35000,
                      "currency": "INR",
                      "numberOfTravelers": 3,
                      "rooms": 2,
                      "preferences": "Lakes and palaces",
                      "travelStyle": "relaxed",
                      "accommodationPreferences": "Lake view hotel",
                      "language": "English"
                    }
                    """);
            Assertions.assertEquals(200, updatedTrip.statusCode());
            Assertions.assertTrue(updatedTrip.body().contains("\"destination\":\"Udaipur\""));
            Assertions.assertTrue(updatedTrip.body().contains("\"rooms\":2"));

            // 4. Cross-user isolation: User B cannot read, update, or delete User A's trip
            Assertions.assertEquals(404, get(userB, "/api/trips/" + tripId).statusCode());
            Assertions.assertEquals(404, putJson(userB, "/api/trips/" + tripId, """
                    {
                      "destination": "Hijack",
                      "startDate": "2027-06-02",
                      "endDate": "2027-06-06",
                      "budget": 1000,
                      "numberOfTravelers": 1
                    }
                    """).statusCode());
            Assertions.assertEquals(404, delete(userB, "/api/trips/" + tripId).statusCode());

            // 5. Create TripPlan linked to User A's trip; verify liveHotelVerified forced false
            HttpResponse<String> createdPlan = postJson(userA, "/api/plans", """
                    {
                      "tripId": %d,
                      "networkId": "tripgenie",
                      "frontAgent": "travel_coordinator",
                      "summary": "Relaxed 5-day Udaipur plan",
                      "destinationsJson": "[{\\"name\\":\\"Udaipur\\"}]",
                      "itineraryJson": "[{\\"dayNumber\\":1,\\"theme\\":\\"City Palace\\"}]",
                      "hotelsJson": "[]",
                      "budgetJson": "{\\"estimatedTotal\\":31000}",
                      "savingsJson": "[\\"Use local auto-rickshaws\\"]",
                      "tipsJson": "[\\"Book sunset ferry early\\"]",
                      "liveHotelVerified": true
                    }
                    """.formatted(tripId));
            Assertions.assertEquals(201, createdPlan.statusCode());
            planId = extractId(createdPlan.body());
            Assertions.assertTrue(createdPlan.body().contains("\"liveHotelVerified\":false"));

            // User B cannot view User A's plan or link a plan to User A's trip
            Assertions.assertEquals(404, get(userB, "/api/plans/" + planId).statusCode());
            Assertions.assertEquals(404, postJson(userB, "/api/plans", """
                    {
                      "tripId": %d,
                      "networkId": "tripgenie",
                      "frontAgent": "travel_coordinator",
                      "summary": "Unauthorized link"
                    }
                    """.formatted(tripId)).statusCode());

            // 6. Create AgentExecutionLog with accidental secret value; verify redaction
            HttpResponse<String> createdLog = postJson(userA, "/api/agent-logs", """
                    {
                      "tripId": %d,
                      "planId": %d,
                      "runId": "run_phase2_test_01",
                      "networkId": "tripgenie",
                      "frontAgent": "travel_coordinator",
                      "status": "completed",
                      "peerExecution": false,
                      "promptSummary": "Plan Udaipur with key sk-shouldneverbesaved1234567890",
                      "agentCalls": 6,
                      "toolCalls": 4,
                      "delegations": 5,
                      "peerCalls": 0,
                      "llmCalls": 8,
                      "durationMs": 4200,
                      "eventsJson": "[{\\"type\\":\\"run_completed\\"}]"
                    }
                    """.formatted(tripId, planId));
            Assertions.assertEquals(201, createdLog.statusCode());
            logId = extractId(createdLog.body());
            Assertions.assertFalse(createdLog.body().contains("sk-shouldneverbesaved1234567890"));
            Assertions.assertTrue(createdLog.body().contains("[REDACTED]"));

            // User B cannot read or delete User A's execution log
            Assertions.assertEquals(404, get(userB, "/api/agent-logs/" + logId).statusCode());
            Assertions.assertEquals(404, delete(userB, "/api/agent-logs/" + logId).statusCode());

            // 7. Deleting User A's trip safely deletes linked plan and unlinks (preserves) log
            Assertions.assertEquals(204, delete(userA, "/api/trips/" + tripId).statusCode());
            Assertions.assertEquals(404, get(userA, "/api/trips/" + tripId).statusCode());
            Assertions.assertEquals(404, get(userA, "/api/plans/" + planId).statusCode());
            HttpResponse<String> preservedLog = get(userA, "/api/agent-logs/" + logId);
            Assertions.assertEquals(200, preservedLog.statusCode());
            Assertions.assertTrue(preservedLog.body().contains("\"tripId\":null"));
            Assertions.assertTrue(preservedLog.body().contains("\"planId\":null"));
        } finally {
            if (logId != null) {
                jdbcTemplate.update("DELETE FROM agent_execution_log WHERE id = ?", logId);
            }
            if (planId != null) {
                jdbcTemplate.update("DELETE FROM trip_plan WHERE id = ?", planId);
            }
            if (tripId != null) {
                jdbcTemplate.update("DELETE FROM trip WHERE id = ?", tripId);
            }
            cleanupUser(userAEmail);
            cleanupUser(userBEmail);
        }
    }

    private AuthSession signIn(String email) throws Exception {
        CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).build();
        String csrfToken = fetchCsrf(client);

        HttpResponse<String> otpResp = client.send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + "/api/auth/request-otp"))
                .header("Content-Type", "application/json")
                .header("X-CSRF-TOKEN", csrfToken)
                .POST(HttpRequest.BodyPublishers.ofString("{\"email\":\"" + email + "\"}"))
                .build(), HttpResponse.BodyHandlers.ofString());
        Assertions.assertEquals(202, otpResp.statusCode());

        HttpResponse<String> verifyResp = client.send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + "/api/auth/verify-otp"))
                .header("Content-Type", "application/json")
                .header("X-CSRF-TOKEN", csrfToken)
                .POST(HttpRequest.BodyPublishers.ofString(
                        "{\"email\":\"" + email + "\",\"otp\":\"" + capturedOtp.get() + "\"}"))
                .build(), HttpResponse.BodyHandlers.ofString());
        Assertions.assertEquals(200, verifyResp.statusCode());

        return new AuthSession(client, fetchCsrf(client));
    }

    private String fetchCsrf(HttpClient client) throws Exception {
        HttpResponse<String> resp = client.send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + "/api/auth/csrf")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
        Assertions.assertEquals(200, resp.statusCode());
        Matcher matcher = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(resp.body());
        Assertions.assertTrue(matcher.find(), "Expected CSRF token");
        return matcher.group(1);
    }

    private HttpResponse<String> get(AuthSession session, String path) throws Exception {
        return session.client().send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + path)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> postJson(AuthSession session, String path, String body) throws Exception {
        return session.client().send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + path))
                .header("Content-Type", "application/json")
                .header("X-CSRF-TOKEN", session.csrfToken())
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> putJson(AuthSession session, String path, String body) throws Exception {
        return session.client().send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + path))
                .header("Content-Type", "application/json")
                .header("X-CSRF-TOKEN", session.csrfToken())
                .PUT(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> delete(AuthSession session, String path) throws Exception {
        return session.client().send(HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + path))
                .header("X-CSRF-TOKEN", session.csrfToken())
                .DELETE().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private Long extractId(String json) {
        Matcher matcher = Pattern.compile("\"id\":(\\d+)").matcher(json);
        Assertions.assertTrue(matcher.find(), "Expected numeric id in response: " + json);
        return Long.parseLong(matcher.group(1));
    }

    private void cleanupUser(String email) {
        jdbcTemplate.update("DELETE FROM email_otp_challenge WHERE email = ?", email);
        jdbcTemplate.update("DELETE FROM app_user WHERE email = ?", email);
        for (String key : Set.of(
                otpCryptography.hash("otp-request-email:" + email),
                otpCryptography.hash("otp-request-ip:127.0.0.1"),
                otpCryptography.hash("otp-verify-email:" + email),
                otpCryptography.hash("otp-verify-ip:127.0.0.1"))) {
            jdbcTemplate.update("DELETE FROM auth_rate_limit WHERE bucket_key = ?", key);
        }
    }

    private String baseUrl() {
        return "http://127.0.0.1:" + port;
    }

    private record AuthSession(HttpClient client, String csrfToken) {
    }
}
