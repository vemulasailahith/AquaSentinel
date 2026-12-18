package com.sample.AquaSentinel.Config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.UserRepo;

/** Opt-in local accounts; never loaded in the normal or test profile. */
@Configuration
@Profile("demo & !test")
public class DemoConfig {
    @Bean
    CommandLineRunner demoAccounts(UserRepo users) {
        return args -> {
            var encoder = new BCryptPasswordEncoder();
            for (Role role : Role.values()) {
                String email = role.name().toLowerCase(java.util.Locale.ROOT) + "@demo.aquasentinel.local";
                if (!users.existsByEmail(email)) {
                    User user = new User();
                    user.setEmail(email);
                    user.setName(switch (role) {
                        case REPORTER -> "Alex Morgan";
                        case COORDINATOR -> "Jordan Lee";
                        case TECHNICIAN -> "Sam Taylor";
                    });
                    user.setRole(role);
                    user.setPasswordHash(encoder.encode("AquaDemo123!"));
                    users.save(user);
                }
            }
        };
    }
}
