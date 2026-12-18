package com.sample.AquaSentinel.Config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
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

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, exception) -> {
                    response.setStatus(401);
                    response.setContentType("application/problem+json");
                    response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Unauthorized\","
                            + "\"status\":401,\"code\":\"UNAUTHORIZED\","
                            + "\"message\":\"Authentication is required\",\"detail\":\"Authentication is required\"}");
                })
                .accessDeniedHandler((request, response, exception) -> {
                    response.setStatus(403);
                    response.setContentType("application/problem+json");
                    response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Forbidden\","
                            + "\"status\":403,\"code\":\"FORBIDDEN\","
                            + "\"message\":\"Your role cannot perform this action\",\"detail\":\"Your role cannot perform this action\"}");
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
                .requestMatchers(HttpMethod.PATCH, "/api/issues/*/review").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.PATCH, "/api/issues/*/triage").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.POST, "/api/issues/*/assignments").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.POST, "/api/issues/*/reopen").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.POST, "/api/issues/*/feedback").hasRole("REPORTER")
                .requestMatchers(HttpMethod.PATCH, "/api/work-orders/*/status").hasRole("TECHNICIAN")
                .requestMatchers(HttpMethod.POST, "/api/work-orders/*/resolution").hasRole("TECHNICIAN")
                .requestMatchers(HttpMethod.GET, "/api/reports/service-performance").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.GET, "/api/reports/analytics").hasRole("COORDINATOR")
                .requestMatchers(HttpMethod.GET, "/api/reports/issues/export").hasRole("COORDINATOR")
                .anyRequest().authenticated()
            )
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable());

        http.addFilterBefore(jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
