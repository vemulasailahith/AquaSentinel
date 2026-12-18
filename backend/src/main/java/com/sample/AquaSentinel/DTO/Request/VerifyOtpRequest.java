
package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class VerifyOtpRequest {

    @Email
    @NotBlank
    @Size(max = 255, message = "Email must contain at most 255 characters")
    private String email;

    @NotBlank
    @Pattern(
        regexp = "\\d{6}",
        message = "OTP must contain exactly 6 digits"
    )
    private String otp;

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getOtp() {
        return otp;
    }

    public void setOtp(String otp) {
        this.otp = otp;
    }
}
