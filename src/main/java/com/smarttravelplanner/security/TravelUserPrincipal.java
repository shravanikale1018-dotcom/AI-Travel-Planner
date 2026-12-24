package com.smarttravelplanner.security;

import java.util.Collection;
import java.util.List;

import com.smarttravelplanner.entity.AppUser;
import com.smarttravelplanner.entity.UserRole;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class TravelUserPrincipal implements UserDetails {

    private final Long userId;
    private final String email;
    private final String displayName;
    private final String phone;
    private final String role;

    public TravelUserPrincipal(Long userId, String email) {
        this(userId, email, null, null, UserRole.USER.name());
    }

    public TravelUserPrincipal(Long userId, String email, String displayName, String phone, String role) {
        this.userId = userId;
        this.email = email;
        this.displayName = displayName;
        this.phone = phone;
        this.role = role == null || role.isBlank() ? UserRole.USER.name() : role;
    }

    public static TravelUserPrincipal from(AppUser user) {
        return new TravelUserPrincipal(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getPhone(),
                user.getRole().name());
    }

    public Long getUserId() {
        return userId;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public String getPassword() {
        return "";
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

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }
}