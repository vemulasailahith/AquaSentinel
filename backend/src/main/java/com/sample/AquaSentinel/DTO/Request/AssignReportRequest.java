
package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class AssignReportRequest {

    @Email(message = "Enter a valid technician email")
    @NotBlank(message = "Technician email is required")
    private String technicianEmail;

    public String getTechnicianEmail() {
        return technicianEmail;
    }

    public void setTechnicianEmail(String technicianEmail) {
        this.technicianEmail = technicianEmail;
    }
}
