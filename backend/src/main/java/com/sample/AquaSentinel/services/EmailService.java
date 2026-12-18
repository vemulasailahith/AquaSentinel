package com.sample.AquaSentinel.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Autowired
    private Environment environment;

    @Autowired
    private JavaMailSender mailSender;

    public void sendOtp(String email, String otp) {

        if (environment.acceptsProfiles(Profiles.of("demo & !test"))) {
            log.info("LOCAL DEMO verification for {}: {} (expires in 5 minutes)", email, otp);
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("AquaSentinel - Email Verification");
        message.setText(
            "Your AquaSentinel verification OTP is: " + otp
            + "\n\nThis OTP is valid for 5 minutes."
        );

        mailSender.send(message);
    }
}
