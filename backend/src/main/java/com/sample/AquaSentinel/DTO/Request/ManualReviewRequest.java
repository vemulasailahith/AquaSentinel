
package com.sample.AquaSentinel.DTO.Request;

import jakarta.validation.constraints.NotNull;

public class ManualReviewRequest {

    @NotNull(message = "Approval decision is required")
    private Boolean approved;

    public Boolean getApproved() {
        return approved;
    }

    public void setApproved(Boolean approved) {
        this.approved = approved;
    }
}
