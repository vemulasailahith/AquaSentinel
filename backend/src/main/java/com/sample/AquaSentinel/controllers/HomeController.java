
package com.sample.AquaSentinel.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {


    @GetMapping("/")
    public String home() {
        return "Welcome to AquaSentinel API!";
    }

    @GetMapping("/api/test")
    public String test() {
        return "AquaSentinel Backend is Working!";
    }

   
    @GetMapping("/api/protected/test")
    public ResponseEntity<String> protectedTest() {
        return ResponseEntity.ok(
            "JWT authentication successful! Welcome to AquaSentinel."
        );
    }

    @GetMapping("/api/coordinator/test")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<String> coordinatorTest() {
        return ResponseEntity.ok(
            "Welcome Coordinator! You have access to this API."
        );
    }


    @GetMapping("/api/technician/test")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<String> technicianTest() {
        return ResponseEntity.ok(
            "Welcome Technician! You have access to this API."
        );
    }


    @GetMapping("/api/reporter/test")
    @PreAuthorize("hasRole('REPORTER')")
    public ResponseEntity<String> reporterTest() {
        return ResponseEntity.ok(
            "Welcome Reporter! You have access to this API."
        );
    }
}
