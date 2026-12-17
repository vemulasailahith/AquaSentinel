package com.sample.AquaSentinel.controllers;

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
}
