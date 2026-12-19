package com.sample.AquaSentinel.services;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Set;

/** Shared API vocabulary and lifecycle rules; persisted values remain strings. */
public final class WorkflowRules {

    public enum Category { PIPE_LEAK, TAP_LEAK, TANK_OVERFLOW, OTHER }
    public enum Priority { LOW, MEDIUM, HIGH, CRITICAL }
    public enum IssueStatus { OPEN, ASSIGNED, ACCEPTED, INSPECTING, IN_PROGRESS, RESOLVED, DUPLICATE, REOPENED }
    public enum MediaPurpose { REPORT, RESOLUTION }

    private WorkflowRules() { }

    public static <E extends Enum<E>> String value(String input, Class<E> type, String field) {
        if (input != null) {
            String normalized = input.trim().toUpperCase(Locale.ROOT);
            try {
                return Enum.valueOf(type, normalized).name();
            } catch (IllegalArgumentException ignored) {
                // Return the same client error for missing and unsupported values.
            }
        }
        throw new BadRequestException(field + " must be one of "
                + java.util.Arrays.toString(type.getEnumConstants()));
    }

    public static void requirePositiveId(Long id) {
        if (id == null || id <= 0) {
            throw new BadRequestException("Id must be a positive number");
        }
    }

    public static boolean allowsStatusUpdate(String current, String requested) {
        if (current == null || requested == null) return false;
        return switch (current) {
            case "ASSIGNED" -> "ACCEPTED".equals(requested);
            case "ACCEPTED" -> Set.of("ACCEPTED", "INSPECTING", "IN_PROGRESS").contains(requested);
            case "INSPECTING" -> Set.of("INSPECTING", "IN_PROGRESS").contains(requested);
            case "IN_PROGRESS" -> "IN_PROGRESS".equals(requested);
            default -> false;
        };
    }

    public static String evidenceUrl(String input) {
        if (input != null && !input.isBlank() && input.trim().length() <= 1024) {
            try {
                URI uri = new URI(input.trim());
                if (("https".equalsIgnoreCase(uri.getScheme())
                        || "http".equalsIgnoreCase(uri.getScheme()))
                        && uri.getHost() != null && uri.getUserInfo() == null) {
                    return input.trim();
                }
            } catch (URISyntaxException ignored) {
                // An invalid evidence URL must never reach persistence.
            }
        }
        throw new UnprocessableEntityException(
                "Evidence URL must be an absolute HTTP or HTTPS URL of at most 1024 characters");
    }
}
