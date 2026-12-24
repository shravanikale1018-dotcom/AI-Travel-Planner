package com.smarttravelplanner;

import java.net.URI;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.smarttravelplanner.service.OtpEmailService;
import com.smarttravelplanner.security.OtpCryptography;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SmartTravelPlannerApplicationTests {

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
	void contextLoads() {
	}

	@Test
	void healthEndpointReturnsUp() throws Exception {
		HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create("http://localhost:" + port + "/api/health"))
				.GET()
				.build();
		HttpResponse<String> response = HttpClient.newHttpClient()
				.send(request, HttpResponse.BodyHandlers.ofString());

		Assertions.assertEquals(200, response.statusCode());
		Assertions.assertTrue(response.body().contains("\"status\":\"UP\""));
	}

	@Test
	void tripTableHasExpectedColumns() {
		Set<String> columns = new HashSet<>(jdbcTemplate.query(
				"SELECT COLUMN_NAME FROM information_schema.columns "
						+ "WHERE table_schema = DATABASE() AND table_name = 'trip'",
				(resultSet, rowNumber) -> resultSet.getString("COLUMN_NAME")));

		Assertions.assertTrue(columns.containsAll(Set.of(
				"id", "destination", "start_date", "end_date", "budget",
				"number_of_travelers", "preferences", "language", "user_id")));
		Assertions.assertEquals(3, jdbcTemplate.queryForObject(
				"SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() "
						+ "AND table_name IN ('app_user', 'email_otp_challenge', 'auth_rate_limit')",
				Integer.class));
	}

	@Test
	void createTripPersistsSubmittedFields() throws Exception {
		String email = "trip-test-" + UUID.randomUUID() + "@example.com";
		String secondEmail = "trip-test-second-" + UUID.randomUUID() + "@example.com";
		long tripId = -1;
		try {
			CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
			HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).build();
			HttpRequest csrfRequest = HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/csrf"))
					.GET().build();
			HttpResponse<String> csrfResponse = client.send(csrfRequest, HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(200, csrfResponse.statusCode());
			Matcher csrfMatcher = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(csrfResponse.body());
			Assertions.assertTrue(csrfMatcher.find(), "The CSRF endpoint should return a token");
			String csrfToken = csrfMatcher.group(1);
			String sessionIdBeforeLogin = sessionId(cookies);

			HttpRequest requestOtp = HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/request-otp"))
					.header("Content-Type", "application/json")
					.header("X-CSRF-TOKEN", csrfToken)
					.POST(HttpRequest.BodyPublishers.ofString("{\"email\":\"" + email + "\"}"))
					.build();
			HttpResponse<String> otpResponse = client.send(requestOtp, HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(202, otpResponse.statusCode());
			Assertions.assertTrue(capturedOtp.get() != null && capturedOtp.get().matches("[0-9]{6}"));

			HttpRequest verifyOtp = HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/verify-otp"))
					.header("Content-Type", "application/json")
					.header("X-CSRF-TOKEN", csrfToken)
					.POST(HttpRequest.BodyPublishers.ofString(
							"{\"email\":\"" + email + "\",\"otp\":\"" + capturedOtp.get() + "\"}"))
					.build();
			HttpResponse<String> loginResponse = client.send(verifyOtp, HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(200, loginResponse.statusCode());
			Assertions.assertTrue(loginResponse.body().contains(email));
			Assertions.assertNotEquals(sessionIdBeforeLogin, sessionId(cookies),
					"Login should rotate the session identifier");
			HttpResponse<String> refreshedCsrfResponse = client.send(csrfRequest, HttpResponse.BodyHandlers.ofString());
			Matcher refreshedCsrfMatcher = Pattern.compile("\"token\":\"([^\"]+)\"")
					.matcher(refreshedCsrfResponse.body());
			Assertions.assertTrue(refreshedCsrfMatcher.find(), "Login should leave a CSRF token available");
			csrfToken = refreshedCsrfMatcher.group(1);

		String requestBody = """
				{
				  "destination": "Ladakh API test",
				  "startDate": "2027-05-10",
				  "endDate": "2027-05-15",
				  "budget": 25000.0,
				  "numberOfTravelers": 2,
				  "preferences": "Mountains and adventure",
				  "language": "English"
				}
				""";
		HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create("http://127.0.0.1:" + port + "/api/trips"))
				.header("Content-Type", "application/json")
				.header("X-CSRF-TOKEN", csrfToken)
				.POST(HttpRequest.BodyPublishers.ofString(requestBody))
				.build();
		HttpResponse<String> response = client
				.send(request, HttpResponse.BodyHandlers.ofString());

		Assertions.assertEquals(201, response.statusCode());
		Matcher idMatcher = Pattern.compile("\\\"id\\\":(\\d+)").matcher(response.body());
		Assertions.assertTrue(idMatcher.find(), "The response should contain the generated trip ID");
		tripId = Long.parseLong(idMatcher.group(1));

			Assertions.assertTrue(tripId > 0);
			Assertions.assertTrue(response.body().contains("\"destination\":\"Ladakh API test\""));
			Map<String, Object> savedTrip = jdbcTemplate.queryForMap("SELECT * FROM trip WHERE id = ?", tripId);

			Assertions.assertEquals("Ladakh API test", savedTrip.get("destination"));
			Assertions.assertEquals(LocalDate.of(2027, 5, 10),
					((java.sql.Date) savedTrip.get("start_date")).toLocalDate());
			Assertions.assertEquals(LocalDate.of(2027, 5, 15),
					((java.sql.Date) savedTrip.get("end_date")).toLocalDate());
			Assertions.assertEquals(25000.0, ((Number) savedTrip.get("budget")).doubleValue());
			Assertions.assertEquals(2, ((Number) savedTrip.get("number_of_travelers")).intValue());
			Assertions.assertEquals("Mountains and adventure", savedTrip.get("preferences"));
			Assertions.assertEquals("English", savedTrip.get("language"));
			Assertions.assertNotNull(savedTrip.get("user_id"));

			HttpResponse<String> myTrips = client.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/trips")).GET().build(),
					HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(200, myTrips.statusCode());
			Assertions.assertTrue(myTrips.body().contains("Ladakh API test"));

			HttpResponse<String> logoutResponse = client.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/logout"))
					.header("X-CSRF-TOKEN", csrfToken)
					.POST(HttpRequest.BodyPublishers.noBody()).build(),
				HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(204, logoutResponse.statusCode());
			HttpResponse<String> loggedOutMe = client.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/me")).GET().build(),
				HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(401, loggedOutMe.statusCode());

			CookieManager secondCookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
			HttpClient secondClient = HttpClient.newBuilder().cookieHandler(secondCookies).build();
			HttpResponse<String> secondCsrfResponse = secondClient.send(csrfRequest,
					HttpResponse.BodyHandlers.ofString());
			Matcher secondCsrfMatcher = Pattern.compile("\"token\":\"([^\"]+)\"")
					.matcher(secondCsrfResponse.body());
			Assertions.assertTrue(secondCsrfMatcher.find());
			String secondCsrfToken = secondCsrfMatcher.group(1);
			HttpResponse<String> secondOtpResponse = secondClient.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/request-otp"))
					.header("Content-Type", "application/json")
					.header("X-CSRF-TOKEN", secondCsrfToken)
					.POST(HttpRequest.BodyPublishers.ofString("{\"email\":\"" + secondEmail + "\"}"))
					.build(), HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(202, secondOtpResponse.statusCode());
			String secondCode = capturedOtp.get();
			HttpResponse<String> secondLogin = secondClient.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/auth/verify-otp"))
					.header("Content-Type", "application/json")
					.header("X-CSRF-TOKEN", secondCsrfToken)
					.POST(HttpRequest.BodyPublishers.ofString(
							"{\"email\":\"" + secondEmail + "\",\"otp\":\"" + secondCode + "\"}"))
					.build(), HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(200, secondLogin.statusCode());
			HttpResponse<String> secondTrips = secondClient.send(HttpRequest.newBuilder()
					.uri(URI.create("http://127.0.0.1:" + port + "/api/trips")).GET().build(),
				HttpResponse.BodyHandlers.ofString());
			Assertions.assertEquals(200, secondTrips.statusCode());
			Assertions.assertFalse(secondTrips.body().contains("Ladakh API test"),
					"A different user's trips must not be returned");
		} finally {
			if (tripId > 0) {
				jdbcTemplate.update("DELETE FROM trip WHERE id = ?", tripId);
			}
			jdbcTemplate.update("DELETE FROM email_otp_challenge WHERE email = ?", email);
			jdbcTemplate.update("DELETE FROM email_otp_challenge WHERE email = ?", secondEmail);
			jdbcTemplate.update("DELETE FROM app_user WHERE email = ?", email);
			jdbcTemplate.update("DELETE FROM app_user WHERE email = ?", secondEmail);
			deleteTestRateLimitBuckets(email);
			deleteTestRateLimitBuckets(secondEmail);
		}
	}

	private String sessionId(CookieManager cookies) {
		for (HttpCookie cookie : cookies.getCookieStore().getCookies()) {
			if ("JSESSIONID".equalsIgnoreCase(cookie.getName())) {
				return cookie.getValue();
			}
		}
		throw new AssertionError("Expected an HttpOnly session cookie");
	}

	private void deleteTestRateLimitBuckets(String email) {
		for (String key : Set.of(
				otpCryptography.hash("otp-request-email:" + email),
				otpCryptography.hash("otp-request-ip:127.0.0.1"),
				otpCryptography.hash("otp-verify-email:" + email),
				otpCryptography.hash("otp-verify-ip:127.0.0.1"))) {
			jdbcTemplate.update("DELETE FROM auth_rate_limit WHERE bucket_key = ?", key);
		}
	}

	@Test
	void anonymousTripListIsRejected() throws Exception {
		HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create("http://127.0.0.1:" + port + "/api/trips"))
				.GET().build();
		HttpResponse<String> response = HttpClient.newHttpClient()
				.send(request, HttpResponse.BodyHandlers.ofString());
		Assertions.assertEquals(401, response.statusCode());
	}
}
