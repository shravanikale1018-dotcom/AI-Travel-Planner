package com.smarttravelplanner.dto;

public class CurrentUserDTO {

    private final Long id;
    private final String email;
    private final String displayName;
    private final String phone;
    private final String role;

    public CurrentUserDTO(Long id, String email) {
        this(id, email, null, null, "USER");
    }

    public CurrentUserDTO(Long id, String email, String displayName, String phone, String role) {
        this.id = id;
        this.email = email;
        this.displayName = displayName;
        this.phone = phone;
        this.role = role == null ? "USER" : role;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getPhone() {
        return phone;
    }

    public String getRole() {
        return role;
    }
}