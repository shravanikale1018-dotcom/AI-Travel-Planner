package com.smarttravelplanner.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.smarttravelplanner.dto.TripRequestDTO;
import com.smarttravelplanner.dto.TripResponseDTO;
import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.Trip;
import com.smarttravelplanner.repository.AgentExecutionLogRepository;
import com.smarttravelplanner.repository.AppUserRepository;
import com.smarttravelplanner.repository.TripPlanRepository;
import com.smarttravelplanner.repository.TripRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripServiceTest {

    @Mock
    private TripRepository tripRepository;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private TripPlanRepository tripPlanRepository;

    @Mock
    private AgentExecutionLogRepository agentExecutionLogRepository;

    private TripService tripService;

    @BeforeEach
    void setUp() {
        tripService = new TripService(
                tripRepository,
                appUserRepository,
                tripPlanRepository,
                agentExecutionLogRepository);
    }

    @Test
    void createTripAssignsTheAuthenticatedOwner() {
        AppUser user = new AppUser("traveller@example.com");
        when(appUserRepository.findById(23L)).thenReturn(Optional.of(user));
        when(tripRepository.save(any(Trip.class))).thenAnswer(invocation -> {
            Trip savedTrip = invocation.getArgument(0);
            savedTrip.setId(71L);
            return savedTrip;
        });

        TripRequestDTO request = new TripRequestDTO();
        request.setDestination("Ladakh");
        request.setStartDate(LocalDate.of(2027, 5, 10));
        request.setEndDate(LocalDate.of(2027, 5, 15));
        request.setBudget(25000.0);
        request.setNumberOfTravelers(2);
        request.setPreferences("Mountains");
        request.setLanguage("English");

        TripResponseDTO response = tripService.createTrip(request, 23L);

        ArgumentCaptor<Trip> tripCaptor = ArgumentCaptor.forClass(Trip.class);
        verify(tripRepository).save(tripCaptor.capture());
        assertEquals(user, tripCaptor.getValue().getUser());
        assertEquals(71L, response.getId());
        assertEquals("Ladakh", response.getDestination());
    }

    @Test
    void getTripsQueriesOnlyForTheAuthenticatedOwner() {
        Trip ownedTrip = new Trip();
        ownedTrip.setId(72L);
        ownedTrip.setDestination("Pune");
        when(tripRepository.findAllByUser_IdOrderByIdDesc(23L)).thenReturn(List.of(ownedTrip));

        List<TripResponseDTO> trips = tripService.getAllTrips(23L);

        assertEquals(1, trips.size());
        assertEquals("Pune", trips.getFirst().getDestination());
        verify(tripRepository).findAllByUser_IdOrderByIdDesc(23L);
    }
}