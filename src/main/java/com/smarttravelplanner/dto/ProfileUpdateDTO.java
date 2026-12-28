package com.smarttravelplanner.dto;

import jakarta.validation.constraints.Size;

public class ProfileUpdateDTO {

    @Size(max = 80)
    private String displayName;

    @Size(max = 30)
    private String phone;

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }
}
