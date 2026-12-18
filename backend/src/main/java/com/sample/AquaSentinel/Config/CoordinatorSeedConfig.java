package com.sample.AquaSentinel.Config;

import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.UserRepo;

/** One-time, explicit seed for coordinator accounts in the configured SQL database. */
@Configuration
@Profile("seed-coordinators & !test")
public class CoordinatorSeedConfig {
    private static final String DEFAULT_PASSWORD = "coordinator";
    private static final List<CoordinatorAccount> ACCOUNTS = List.of(
            new CoordinatorAccount("Lahith", "lahith@coordinator.com"),
            new CoordinatorAccount("Mario", "mario@coordinator.com"),
            new CoordinatorAccount("Yesubabu", "yesubabu@coordinator.com"),
            new CoordinatorAccount("Bhanu", "bhanu@coordinator.com"));

    @Bean
    CommandLineRunner seedCoordinatorAccounts(UserRepo users) {
        return args -> {
            var encoder = new BCryptPasswordEncoder();
            for (CoordinatorAccount account : ACCOUNTS) {
                if (users.existsByEmail(account.email())) {
                    continue;
                }

                User user = new User();
                user.setEmail(account.email());
                user.setName(account.name());
                user.setRole(Role.COORDINATOR);
                user.setPasswordHash(encoder.encode(DEFAULT_PASSWORD));
                users.save(user);
            }
            System.out.println("Coordinator account seeding completed.");
        };
    }

    private record CoordinatorAccount(String name, String email) { }
}
