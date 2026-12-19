package com.sample.AquaSentinel.Config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.UserRepo;

import java.util.List;

/** Opt-in demo and presentation accounts; never loaded in the normal or test profile. */
@Configuration
@Profile({"demo & !test", "presentation & !test"})
public class DemoConfig {
    @Bean
    CommandLineRunner demoAccounts(UserRepo users) {
        return args -> {
            var encoder = new BCryptPasswordEncoder();
            for (Role role : Role.values()) {
                String email = role.name().toLowerCase(java.util.Locale.ROOT) + "@demo.aquasentinel.local";
                String name = switch (role) {
                    case REPORTER -> "Alex Morgan";
                    case COORDINATOR -> "Jordan Lee";
                    case TECHNICIAN -> "Sam Taylor";
                };
                addIfMissing(users, encoder, name, email, role, "AquaDemo123!");
            }

            List<DemoAccount> coordinators = List.of(
                    new DemoAccount("Lahith", "lahith@coordinator.com"),
                    new DemoAccount("Mario", "mario@coordinator.com"),
                    new DemoAccount("Yesubabu", "yesubabu@coordinator.com"),
                    new DemoAccount("Bhanu", "bhanu@coordinator.com"));
            for (DemoAccount account : coordinators) {
                addIfMissing(users, encoder, account.name(), account.email(),
                        Role.COORDINATOR, "coordinator");
            }
        };
    }

    private static void addIfMissing(UserRepo users, BCryptPasswordEncoder encoder,
                                     String name, String email, Role role, String password) {
        if (users.existsByEmail(email)) {
            return;
        }
        User user = new User();
        user.setEmail(email);
        user.setName(name);
        user.setRole(role);
        user.setPasswordHash(encoder.encode(password));
        users.save(user);
    }

    private record DemoAccount(String name, String email) { }
}
