package com.smarttravelplanner.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class HotelBookingRequestDTO {
    @NotNull
    private Long roomId;

    @NotNull
    @FutureOrPresent(message = "Check-in date cannot be in the past.")
    private LocalDate checkIn;

    @NotNull
    private LocalDate checkOut;

    @Min(1)
    @Max(50)
    private int adults = 1;

    @Min(0)
    @Max(49)
    private int children;

    @Min(1)
    @Max(20)
    private int rooms = 1;

    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }
    public LocalDate getCheckIn() { return checkIn; }
    public void setCheckIn(LocalDate checkIn) { this.checkIn = checkIn; }
    public LocalDate getCheckOut() { return checkOut; }
    public void setCheckOut(LocalDate checkOut) { this.checkOut = checkOut; }
    public int getAdults() { return adults; }
    public void setAdults(int adults) { this.adults = adults; }
    public int getChildren() { return children; }
    public void setChildren(int children) { this.children = children; }
    public int getRooms() { return rooms; }
    public void setRooms(int rooms) { this.rooms = rooms; }
}
