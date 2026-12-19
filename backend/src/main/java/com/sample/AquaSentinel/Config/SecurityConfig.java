package com.sample.AquaSentinel.Config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.sample.AquaSentinel.Security.JwtAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${FRONTEND_ORIGIN:http://localhost:5173}")
    private String frontendOrigins;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, exception) -> {
                    response.setStatus(401);
                    response.setContentType("application/problem+json");
                    response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Unauthorized\","
                            + "\"status\":401,\"detail\":\"Authentication is required\"}");
                })
                .accessDeniedHandler((request, response, exception) -> {
                    response.setStatus(403);
                    response.setContentType("application/problem+json");
                    response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Forbidden\","
                            + "\"status\":403,\"detail\":\"Your role cannot perform this action\"}");
                }))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/api/test", "/api/auth/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/users/technicians").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.GET, "/api/issues/*/feedback/mine").hasRole("REPORTER")
                .requestMatchers(HttpMethod.POST, "/api/issues").hasRole("REPORTER")
                .requestMatchers(HttpMethod.GET, "/api/issues/mine").hasRole("REPORTER")
                .requestMatchers(HttpMethod.GET, "/api/work-orders/mine").hasRole("TECHNICIAN")
                .requestMatchers(HttpMethod.GET, "/api/issues").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.PATCH, "/api/issues/*/triage").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.POST, "/api/issues/*/assignments").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.POST, "/api/issues/*/feedback").hasRole("REPORTER")
                .requestMatchers(HttpMethod.PATCH, "/api/work-orders/*/status").hasRole("TECHNICIAN")
                .requestMatchers(HttpMethod.POST, "/api/work-orders/*/resolution").hasRole("TECHNICIAN")
                .requestMatchers(HttpMethod.GET, "/api/reports/service-performance").hasRole("COORDINATOR")
                .anyRequest().authenticated()
            )
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable());

        http.addFilterBefore(jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.stream(frontendOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isBlank())
                .toList();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setExposedHeaders(List.of("Content-Disposition"));
        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
