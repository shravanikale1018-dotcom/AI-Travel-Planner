package com.smarttravelplanner.controller;

import java.time.LocalDate;

import com.smarttravelplanner.dto.TripRequestDTO;
import com.smarttravelplanner.dto.TripResponseDTO;
import com.smarttravelplanner.security.TravelUserPrincipal;
import com.smarttravelplanner.service.TripService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.context.annotation.Import;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TripController.class)
@Import({
  com.smarttravelplanner.config.SecurityConfig.class,
  ServletWebSecurityAutoConfiguration.class,
  SecurityFilterAutoConfiguration.class
})
class TripControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TripService tripService;

    @Test
    void createTripReturnsCreatedResponse() throws Exception {
        TripResponseDTO response = new TripResponseDTO();
        response.setId(42L);
        response.setDestination("Ladakh");
        response.setStartDate(LocalDate.of(2027, 5, 10));
        response.setEndDate(LocalDate.of(2027, 5, 15));
        response.setBudget(25000.0);
        response.setNumberOfTravelers(2);
        response.setPreferences("Mountains and adventure");
        response.setLanguage("English");

        when(tripService.createTrip(any(TripRequestDTO.class), org.mockito.ArgumentMatchers.eq(17L)))
          .thenReturn(response);

        mockMvc.perform(post("/api/trips")
            .with(SecurityMockMvcRequestPostProcessors.user(
              new TravelUserPrincipal(17L, "traveller@example.com")))
            .with(SecurityMockMvcRequestPostProcessors.csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "destination": "Ladakh",
                                  "startDate": "2027-05-10",
                                  "endDate": "2027-05-15",
                                  "budget": 25000.0,
                                  "numberOfTravelers": 2,
                                  "preferences": "Mountains and adventure",
                                  "language": "English"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.destination").value("Ladakh"))
                .andExpect(jsonPath("$.startDate").value("2027-05-10"))
                .andExpect(jsonPath("$.endDate").value("2027-05-15"))
                .andExpect(jsonPath("$.budget").value(25000.0))
                .andExpect(jsonPath("$.numberOfTravelers").value(2))
                .andExpect(jsonPath("$.preferences").value("Mountains and adventure"))
                .andExpect(jsonPath("$.language").value("English"));

        verify(tripService).createTrip(any(TripRequestDTO.class), org.mockito.ArgumentMatchers.eq(17L));
      }

      @Test
      void tripsRequireAuthentication() throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/trips"))
            .andExpect(status().isUnauthorized());
    }
}