package com.sample.AquaSentinel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.test.context.support.TestExecutionEvent;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.sample.AquaSentinel.Enums.Role;
import com.sample.AquaSentinel.Security.JwtService;
import com.sample.AquaSentinel.models.User;
import com.sample.AquaSentinel.repo.EmailVerificationRepo;
import com.sample.AquaSentinel.repo.UserRepo;
import com.sample.AquaSentinel.services.EmailService;
import com.sample.AquaSentinel.services.IssueService;
import com.sample.AquaSentinel.DTO.Request.CreateIssueRequest;
import jakarta.validation.ConstraintViolationException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkflowApiTests {

    private static final String PASSWORD = "WorkflowPass123";
    private static final String ISSUE = """
            {"category":"PIPE_LEAK","description":"Leaking roadside pipe",
             "address":"Central Park","latitude":17.385,"longitude":78.4867}
            """;
    private static final String RESOLUTION = """
            {"repairNotes":"Replaced connector and tested the line",
             "evidenceUrl":"https://example.com/repair.jpg"}
            """;

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepo users;
    @Autowired EmailVerificationRepo verifications;
    @Autowired JwtService jwt;
    @Autowired IssueService issueService;
    @MockitoBean EmailService email;

    private final Map<String, String> otps = new HashMap<>();
    private User reporter;
    private User otherReporter;
    private User technician;
    private User otherTechnician;
    private String reporterToken;
    private String otherReporterToken;
    private String coordinatorToken;
    private String technicianToken;
    private String otherTechnicianToken;

    @BeforeEach
    void prepare() throws Exception {
        // Tests use committed HTTP transactions, so clean child records before parents.
        jdbc.update("delete from notifications");
        jdbc.update("delete from feedback");
        jdbc.update("delete from resolutions");
        jdbc.update("delete from issue_events");
        jdbc.update("delete from issue_media");
        jdbc.update("delete from work_orders");
        jdbc.update("update water_issues set duplicate_of_issue_id = null");
        jdbc.update("delete from water_issues");
        jdbc.update("delete from email_verifications");
        jdbc.update("delete from users");
        otps.clear();
        doAnswer(invocation -> {
            otps.put(invocation.getArgument(0), invocation.getArgument(1));
            return null;
        }).when(email).sendOtp(anyString(), anyString());

        String hash = new BCryptPasswordEncoder().encode(PASSWORD);
        reporter = seed("reporter@example.com", Role.REPORTER, hash);
        otherReporter = seed("other-reporter@example.com", Role.REPORTER, hash);
        User coordinator = seed("coordinator@example.com", Role.COORDINATOR, hash);
        technician = seed("technician@example.com", Role.TECHNICIAN, hash);
        otherTechnician = seed("other-tech@example.com", Role.TECHNICIAN, hash);
        reporterToken = login(reporter.getEmail());
        otherReporterToken = login(otherReporter.getEmail());
        coordinatorToken = login(coordinator.getEmail());
        technicianToken = login(technician.getEmail());
        otherTechnicianToken = login(otherTechnician.getEmail());
    }

    @Test
    void completeWorkflowPersistsRecordsAndExposesRoleQueuesAndHistory() throws Exception {
        long issue = createIssue();
        call("GET", "/api/issues/mine", reporterToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].reporterId").value(reporter.getId()));
        call("GET", "/api/issues/mine", otherReporterToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(0));
        call("GET", "/api/issues?status=OPEN&area=central", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(1));
        call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                "{\"priority\":\"high\"}", 200).andExpect(jsonPath("$.priority").value("HIGH"));
        long work = assign(issue);
        call("GET", "/api/work-orders/mine", technicianToken, null, 200)
                .andExpect(jsonPath("$.content[0].id").value(work));
        call("GET", "/api/work-orders/mine", otherTechnicianToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(0));
        for (String state : new String[]{"ACCEPTED", "INSPECTING", "IN_PROGRESS"}) {
            update(work, state, technicianToken, 200);
        }
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                RESOLUTION, 201).andExpect(jsonPath("$.workOrderId").value(work));
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken,
                "{\"rating\":5,\"comment\":\"Quick repair\"}", 201);
        call("GET", "/api/issues/" + issue, reporterToken, null, 200)
                .andExpect(jsonPath("$.status").value("RESOLVED"));
        call("GET", "/api/issues/" + issue, technicianToken, null, 200);
        call("GET", "/api/work-orders/" + work, coordinatorToken, null, 200)
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.resolutionId").isNumber());
        call("GET", "/api/issues/" + issue + "/history", reporterToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(7))
                .andExpect(jsonPath("$.content[0].newStatus").value("OPEN"))
                .andExpect(jsonPath("$.content[6].newStatus").value("RESOLVED"));
        assertThat(jdbc.queryForObject("select count(*) from resolutions", Long.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from feedback", Long.class)).isEqualTo(1);
        call("GET", "/api/reports/service-performance", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.resolvedIssues").value(1))
                .andExpect(jsonPath("$.resolutionRate").value(100.0));
    }

    @Test
    void registrationRequiresValidOtpAndAlwaysCreatesReporter() throws Exception {
        call("POST", "/api/auth/register", null, """
                {"name":"New Reporter","email":"NEW@example.com",
                 "password":"WorkflowPass123","role":"COORDINATOR"}
                """, 200);
        assertThat(users.existsByEmail("new@example.com")).isFalse();
        var pending = verifications.findByEmail("new@example.com").orElseThrow();
        assertThat(pending.getOtp()).hasSize(60);
        assertThat(pending.getOtp()).isNotEqualTo(otps.get("new@example.com"));
        assertThat(new BCryptPasswordEncoder().matches(PASSWORD, pending.getPasswordHash())).isTrue();
        call("POST", "/api/auth/login", null,
                "{\"email\":\"new@example.com\",\"password\":\"WorkflowPass123\"}", 401);
        call("POST", "/api/auth/verify-otp", null,
                "{\"email\":\"new@example.com\",\"otp\":\"abcdef\"}", 400);
        String wrongOtp = "000000".equals(otps.get("new@example.com")) ? "111111" : "000000";
        call("POST", "/api/auth/verify-otp", null,
                "{\"email\":\"new@example.com\",\"otp\":\"" + wrongOtp + "\"}", 400);
        call("POST", "/api/auth/verify-otp", null,
                "{\"email\":\"NEW@example.com\",\"otp\":\"" + otps.get("new@example.com") + "\"}", 200);
        assertThat(verifications.findByEmail("new@example.com")).isEmpty();
        assertThat(users.findByEmail("new@example.com").orElseThrow().getRole()).isEqualTo(Role.REPORTER);
        call("POST", "/api/auth/login", null,
                "{\"email\":\"NEW@example.com\",\"password\":\"WorkflowPass123\"}", 200)
                .andExpect(jsonPath("$.role").value("REPORTER"))
                .andExpect(jsonPath("$.token").isString());
        call("POST", "/api/auth/register", null,
                "{\"name\":\"Again\",\"email\":\"new@example.com\",\"password\":\"WorkflowPass123\"}", 409);
    }

    @Test
    void expiredOtpCannotCreateAccount() throws Exception {
        call("POST", "/api/auth/register", null,
                "{\"name\":\"Expired\",\"email\":\"expired@example.com\",\"password\":\"WorkflowPass123\"}", 200);
        var pending = verifications.findByEmail("expired@example.com").orElseThrow();
        pending.setExpiryTime(LocalDateTime.now().minusMinutes(1));
        verifications.save(pending);
        call("POST", "/api/auth/verify-otp", null,
                "{\"email\":\"expired@example.com\",\"otp\":\"" + otps.get("expired@example.com") + "\"}", 400)
                .andExpect(jsonPath("$.detail").value("Invalid or expired OTP"));
        assertThat(users.existsByEmail("expired@example.com")).isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "not-a-jwt"})
    void missingOrMalformedTokenReturns401(String token) throws Exception {
        call("GET", "/api/issues/mine", token.isEmpty() ? null : token, null, 401)
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void expiredTokenAndBadPasswordAreRejected() throws Exception {
        var expiredJwt = new JwtService(
                "dGVzdC1vbmx5LXNlY3JldC1rZXktZm9yLWFxdWFzZW50aW5lbC0xMjM0NTY=", -10000);
        call("GET", "/api/issues/mine", expiredJwt.generateToken(reporter), null, 401);
        call("POST", "/api/auth/login", null,
                "{\"email\":\"reporter@example.com\",\"password\":\"wrong\"}", 401)
                .andExpect(jsonPath("$.detail").value("Invalid email or password"));
    }

    @Test
    void rolesAndOwnershipAreCheckedOnReadsAndWrites() throws Exception {
        long issue = createIssue();
        long work = assign(issue);
        call("GET", "/api/issues", reporterToken, null, 403);
        call("POST", "/api/issues", coordinatorToken, ISSUE, 403);
        call("GET", "/api/issues/mine", technicianToken, null, 403);
        call("GET", "/api/work-orders/mine", reporterToken, null, 403);
        call("GET", "/api/issues/" + issue, otherReporterToken, null, 403);
        call("GET", "/api/issues/" + issue + "/history", otherTechnicianToken, null, 403);
        call("GET", "/api/work-orders/" + work, reporterToken, null, 403);
        call("GET", "/api/work-orders/" + work, otherTechnicianToken, null, 403);
        update(work, "ACCEPTED", otherTechnicianToken, 403);
        update(work, "ACCEPTED", coordinatorToken, 403);
        call("POST", "/api/work-orders/" + work + "/resolution", otherTechnicianToken, RESOLUTION, 403);
        assertThat(jdbc.queryForObject("select status from work_orders where id=?", String.class, work))
                .isEqualTo("ASSIGNED");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{\"category\":\"PIPE_LEAK\",\"description\":\"Leak\"}",
            "{\"category\":\"PIPE_LEAK\",\"description\":\"Leak\",\"latitude\":17,\"address\":\"Park\"}",
            "{\"category\":\"PIPE_LEAK\",\"description\":\"Leak\",\"latitude\":91,\"longitude\":78}",
            "{\"category\":\"PIPE_LEAK\",\"description\":\"Leak\",\"address\":\"Park\",\"observedAt\":\"invalid\"}",
            "{bad-json"
    })
    void invalidIssueDoesNotPersistAnything(String body) throws Exception {
        call("POST", "/api/issues", reporterToken, body, 400)
                .andExpect(jsonPath("$.detail").isString());
        assertThat(jdbc.queryForObject("select count(*) from water_issues", Long.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from issue_events", Long.class)).isZero();
    }

    @Test
    void validationErrorsIdentifyTheFieldAndMissingRecordsReturn404() throws Exception {
        call("POST", "/api/issues", reporterToken, "{}", 400)
                .andExpect(jsonPath("$.errors.category").isString())
                .andExpect(jsonPath("$.errors.description").isString());
        call("GET", "/api/issues/999999", reporterToken, null, 404);
        call("GET", "/api/work-orders/999999", technicianToken, null, 404);
        call("GET", "/api/issues/mine?page=-1", reporterToken, null, 400);
        call("GET", "/api/work-orders/mine?size=101", technicianToken, null, 400);
        call("GET", "/api/issues?page=bad", coordinatorToken, null, 400);
    }

    @Test
    void assignmentsAndTransitionsRejectInvalidActionsWithoutPartialUpdates() throws Exception {
        long issue = createIssue();
        call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                "{\"technicianId\":" + reporter.getId() + "}", 403);
        assertThat(jdbc.queryForObject("select count(*) from work_orders", Long.class)).isZero();
        long work = assign(issue);
        call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                "{\"technicianId\":" + technician.getId() + "}", 409);
        update(work, "IN_PROGRESS", technicianToken, 409);
        update(work, "RESOLVED", technicianToken, 409);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 422);
        update(work, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                "{\"repairNotes\":\"Fixed\"}", 422);
        assertThat(jdbc.queryForObject("select count(*) from resolutions", Long.class)).isZero();
        call("GET", "/api/issues/" + issue, reporterToken, null, 200)
                .andExpect(jsonPath("$.status").value("ACCEPTED"));
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 201);
        update(work, "RESOLVED", technicianToken, 409);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 409);
        call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                "{\"priority\":\"LOW\"}", 409);
    }

    @Test
    void feedbackRequiresResolvedIssueOwnerAndSingleSubmission() throws Exception {
        long issue = createIssue();
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken, "{\"rating\":5}", 409);
        long work = assign(issue);
        update(work, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 201);
        call("POST", "/api/issues/" + issue + "/feedback", otherReporterToken, "{\"rating\":5}", 403);
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken, "{\"rating\":6}", 400);
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken, "{\"rating\":5}", 201);
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken, "{\"rating\":4}", 409);
        assertThat(jdbc.queryForObject("select count(*) from feedback", Long.class)).isEqualTo(1);
    }

    @Test
    void duplicateLinksCannotCreateChainsOrInvalidateActiveWork() throws Exception {
        long canonical = createIssue();
        long duplicate = createIssue();
        long third = createIssue();
        triageDuplicate(duplicate, duplicate, 409);
        triageDuplicate(duplicate, canonical, 200);
        triageDuplicate(third, duplicate, 409);
        triageDuplicate(canonical, third, 409);
        call("POST", "/api/issues/" + duplicate + "/assignments", coordinatorToken,
                "{\"technicianId\":" + technician.getId() + "}", 409);
        assign(third);
        triageDuplicate(third, canonical, 409);
        call("GET", "/api/issues/" + third, reporterToken, null, 200)
                .andExpect(jsonPath("$.status").value("ASSIGNED"));
        assign(canonical);
        call("GET", "/api/issues/" + duplicate, reporterToken, null, 200)
                .andExpect(jsonPath("$.canonicalStatus").value("ASSIGNED"));
    }

    @Test
    void swaggerDocumentationIsAccessibleBeforeLogin() throws Exception {
        call("GET", "/v3/api-docs", null, null, 200)
                .andExpect(jsonPath("$.paths['/api/issues/mine']").exists());
        call("GET", "/swagger-ui/index.html", null, null, 200);
    }

    @Test
    void dashboardProfileTechnicianDirectoryAndFeedbackSupportFrontend() throws Exception {
        call("GET", "/api/users/me", reporterToken, null, 200)
                .andExpect(jsonPath("$.email").value(reporter.getEmail()))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        call("GET", "/api/users/technicians", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].role").value("TECHNICIAN"))
                .andExpect(jsonPath("$.content[0].passwordHash").doesNotExist());
        call("GET", "/api/users/technicians", reporterToken, null, 403);
        call("GET", "/api/users/technicians", technicianToken, null, 403);
        call("GET", "/api/options", reporterToken, null, 200)
                .andExpect(jsonPath("$.categories[0]").value("PIPE_LEAK"));
        long issue = createIssue();
        long work = assign(issue);
        call("GET", "/api/dashboard", reporterToken, null, 200)
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.active").value(1));
        call("GET", "/api/dashboard", otherReporterToken, null, 200)
                .andExpect(jsonPath("$.total").value(0));
        call("GET", "/api/dashboard", technicianToken, null, 200)
                .andExpect(jsonPath("$.total").value(1));
        call("GET", "/api/dashboard", otherTechnicianToken, null, 200)
                .andExpect(jsonPath("$.total").value(0));
        call("GET", "/api/issues/" + issue + "/feedback/mine", reporterToken, null, 204);
        call("GET", "/api/issues/" + issue + "/feedback/mine", otherReporterToken, null, 403);
        update(work, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 201);
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken, "{\"rating\":5}", 201);
        call("GET", "/api/issues/" + issue + "/feedback/mine", reporterToken, null, 200)
                .andExpect(jsonPath("$.rating").value(5));
        call("GET", "/api/issues/" + issue, reporterToken, null, 200)
                .andExpect(jsonPath("$.workOrderId").value(work))
                .andExpect(jsonPath("$.resolution.repairNotes").isString());
        call("GET", "/api/dashboard", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.resolved").value(1));
    }

    @Test
    void controlledValuesNormalizeAndRejectUnsupportedInput() throws Exception {
        call("POST", "/api/issues", reporterToken,
                ISSUE.replace("PIPE_LEAK", " pipe_leak "), 201)
                .andExpect(jsonPath("$.category").value("PIPE_LEAK"));
        for (String category : new String[]{"TAP_LEAK", "TANK_OVERFLOW", "OTHER"}) {
            call("POST", "/api/issues", reporterToken, ISSUE.replace("PIPE_LEAK", category), 201);
        }
        long issue = createIssue();
        for (String priority : new String[]{"LOW", "MEDIUM", "HIGH", "CRITICAL"}) {
            call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                    "{\"priority\":\" " + priority.toLowerCase(java.util.Locale.ROOT) + " \"}", 200)
                    .andExpect(jsonPath("$.priority").value(priority));
        }
        long eventCount = jdbc.queryForObject("select count(*) from issue_events", Long.class);
        call("POST", "/api/issues", reporterToken, ISSUE.replace("PIPE_LEAK", "UNKNOWN"), 400);
        call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                "{\"priority\":\"URGENT\"}", 400);
        call("GET", "/api/issues?status=UNKNOWN", coordinatorToken, null, 400);
        assertThat(jdbc.queryForObject("select count(*) from issue_events", Long.class)).isEqualTo(eventCount);
        call("GET", "/api/issues/" + issue, reporterToken, null, 200)
                .andExpect(jsonPath("$.priority").value("CRITICAL"));
    }

    @Test
    void invalidDatesAndIdsDoNotCreateAssignmentsOrResolutions() throws Exception {
        var invalidIssue = mapper.readTree(ISSUE).deepCopy();
        ((tools.jackson.databind.node.ObjectNode) invalidIssue).put("observedAt", "2999-01-01T00:00:00");
        call("POST", "/api/issues", reporterToken, mapper.writeValueAsString(invalidIssue), 400)
                .andExpect(jsonPath("$.errors.observedAt").exists());
        long issue = createIssue();
        call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                "{\"technicianId\":" + technician.getId() + ",\"dueAt\":\"2000-01-01T00:00:00\"}", 400)
                .andExpect(jsonPath("$.errors.dueAt").exists());
        for (String id : new String[]{"0", "-1"}) {
            call("GET", "/api/issues/" + id, reporterToken, null, 400);
            call("GET", "/api/work-orders/" + id, technicianToken, null, 400);
            call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                    "{\"technicianId\":" + id + "}", 400);
            call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                    "{\"duplicateIssueId\":" + id + "}", 400);
        }
        assertThat(jdbc.queryForObject("select count(*) from work_orders", Long.class)).isZero();
        long work = assign(issue);
        update(work, "ACCEPTED", technicianToken, 200);
        var completion = (tools.jackson.databind.node.ObjectNode) mapper.readTree(RESOLUTION);
        completion.put("resolvedAt", "2999-01-01T00:00:00");
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(completion), 400);
        completion.put("resolvedAt", "2000-01-01T00:00:00");
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(completion), 422);
        // A completion after observation but before work acceptance is also invalid.
        jdbc.update("update water_issues set observed_at=? where id=?", LocalDateTime.now().minusDays(2), issue);
        completion.put("resolvedAt", LocalDateTime.now().minusDays(1).toString());
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(completion), 422);
        assertThat(jdbc.queryForObject("select count(*) from resolutions", Long.class)).isZero();
        assertThat(jdbc.queryForObject("select status from work_orders where id=?", String.class, work))
                .isEqualTo("ACCEPTED");
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "file:///repair.jpg", "/repair.jpg",
            "https://", "https://user:password@example.com/repair.jpg", "https://exa mple.com/repair.jpg"})
    void invalidEvidenceDoesNotResolveWork(String evidence) throws Exception {
        long issue = createIssue();
        long work = assign(issue);
        update(work, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(Map.of("repairNotes", "Fixed", "evidenceUrl", evidence)), 422);
        assertThat(jdbc.queryForObject("select count(*) from resolutions", Long.class)).isZero();
        assertThat(jdbc.queryForObject("select status from water_issues where id=?", String.class, issue))
                .isEqualTo("ACCEPTED");
    }

    @Test
    void excessiveTextIsRejectedBeforePersistence() throws Exception {
        var issueBody = (tools.jackson.databind.node.ObjectNode) mapper.readTree(ISSUE);
        issueBody.put("description", "x".repeat(10001));
        call("POST", "/api/issues", reporterToken, mapper.writeValueAsString(issueBody), 400);
        long issue = createIssue();
        long work = assign(issue);
        call("PATCH", "/api/work-orders/" + work + "/status", technicianToken,
                mapper.writeValueAsString(Map.of("status", "ACCEPTED", "note", "x".repeat(5001))), 400);
        update(work, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(Map.of("repairNotes", "x".repeat(10001),
                        "evidenceUrl", "https://example.com/repair.jpg")), 400);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken,
                mapper.writeValueAsString(Map.of("repairNotes", "Fixed",
                        "evidenceUrl", "https://example.com/" + "x".repeat(1024))), 422);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 201);
        call("POST", "/api/issues/" + issue + "/feedback", reporterToken,
                mapper.writeValueAsString(Map.of("rating", 5, "comment", "x".repeat(5001))), 400);
        assertThat(jdbc.queryForObject("select count(*) from feedback", Long.class)).isZero();
    }

    @Test
    void statusTransitionMatrixRejectsBackwardSkippedAndTerminalUpdates() throws Exception {
        Map<String, Set<String>> allowed = Map.of(
                "ASSIGNED", Set.of("ACCEPTED"),
                "ACCEPTED", Set.of("ACCEPTED", "INSPECTING", "IN_PROGRESS"),
                "INSPECTING", Set.of("INSPECTING", "IN_PROGRESS"),
                "IN_PROGRESS", Set.of("IN_PROGRESS"),
                "RESOLVED", Set.of());
        long issue = createIssue();
        long work = assign(issue);
        for (var entry : allowed.entrySet()) {
            for (String requested : new String[]{"ASSIGNED", "ACCEPTED", "INSPECTING", "IN_PROGRESS",
                    "RESOLVED", "OPEN", "DUPLICATE", "REOPENED", "UNKNOWN"}) {
                jdbc.update("update work_orders set status=? where id=?", entry.getKey(), work);
                jdbc.update("update water_issues set status=? where id=?", entry.getKey(), issue);
                long events = jdbc.queryForObject("select count(*) from issue_events", Long.class);
                boolean accepted = entry.getValue().contains(requested);
                update(work, requested, technicianToken, accepted ? 200 : 409);
                String expected = accepted ? requested : entry.getKey();
                assertThat(jdbc.queryForObject("select status from work_orders where id=?", String.class, work))
                        .as("%s -> %s", entry.getKey(), requested).isEqualTo(expected);
                assertThat(jdbc.queryForObject("select status from water_issues where id=?", String.class, issue))
                        .isEqualTo(expected);
                assertThat(jdbc.queryForObject("select count(*) from issue_events", Long.class))
                        .isEqualTo(events + (accepted ? 1 : 0));
            }
        }
    }

    @Test
    void inconsistentStatesCannotBeOverwrittenByTechnician() throws Exception {
        long issue = createIssue();
        long work = assign(issue);
        jdbc.update("update water_issues set status='DUPLICATE' where id=?", issue);
        update(work, "ACCEPTED", technicianToken, 409);
        call("POST", "/api/work-orders/" + work + "/resolution", technicianToken, RESOLUTION, 409);
        assertThat(jdbc.queryForObject("select status from water_issues where id=?", String.class, issue))
                .isEqualTo("DUPLICATE");
        jdbc.update("update water_issues set status='ACCEPTED' where id=?", issue);
        jdbc.update("delete from work_orders where id=?", work);
        call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                "{\"technicianId\":" + technician.getId() + "}", 409);
    }

    @Test
    void roleMatrixProtectsEveryPrivilegedWriteAndReportingEndpoint() throws Exception {
        long issue = createIssue();
        long work = assign(issue);
        for (String token : new String[]{reporterToken, technicianToken}) {
            call("PATCH", "/api/issues/" + issue + "/triage", token, "{\"priority\":\"LOW\"}", 403);
            call("POST", "/api/issues/" + issue + "/assignments", token,
                    "{\"technicianId\":" + technician.getId() + "}", 403);
            call("GET", "/api/reports/service-performance", token, null, 403);
        }
        for (String token : new String[]{coordinatorToken, technicianToken}) {
            call("POST", "/api/issues/" + issue + "/feedback", token, "{\"rating\":5}", 403);
        }
        for (String token : new String[]{reporterToken, coordinatorToken}) {
            update(work, "ACCEPTED", token, 403);
            call("POST", "/api/work-orders/" + work + "/resolution", token, RESOLUTION, 403);
        }
        call("GET", "/api/issues/" + issue + "/history", otherReporterToken, null, 403);
        call("GET", "/api/issues/" + issue, otherTechnicianToken, null, 403);
        // Authorities come from the stored role on each request, even for an older JWT.
        reporter.setRole(Role.TECHNICIAN);
        users.save(reporter);
        call("POST", "/api/issues", reporterToken, ISSUE, 403);
    }

    @Test
    @WithMockUser(username = "reporter@example.com", roles = "REPORTER",
            setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void serviceCallsEnforceRoleIdentityAndInputValidation() {
        // These calls bypass controllers and the HTTP security rules.
        assertThatThrownBy(() -> issueService.search(null, null, 0, 20))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> issueService.listMine(otherReporter, 0, 20))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> issueService.create(new CreateIssueRequest(), reporter))
                .isInstanceOf(ConstraintViolationException.class);
        assertThat(jdbc.queryForObject("select count(*) from water_issues", Long.class)).isZero();
    }

    @Test
    void oversizedPasswordsAndNonFiniteCoordinatesReturnClientErrors() throws Exception {
        call("POST", "/api/auth/register", null, mapper.writeValueAsString(Map.of(
                "name", "Reporter", "email", "new@example.com", "password", "é".repeat(37))), 400);
        call("POST", "/api/auth/login", null, mapper.writeValueAsString(Map.of(
                "email", reporter.getEmail(), "password", "x".repeat(73))), 401);
        for (String value : new String[]{"NaN", "Infinity", "-Infinity"}) {
            call("POST", "/api/issues", reporterToken,
                    ISSUE.replace("17.385", "\"" + value + "\""), 400);
        }
        assertThat(verifications.findByEmail("new@example.com")).isEmpty();
        assertThat(jdbc.queryForObject("select count(*) from water_issues", Long.class)).isZero();
    }

    @Test
    void categoryLoginEnforcesRolePortalAndDashboardsReturnRoleBreakdowns() throws Exception {
        call("POST", "/api/auth/login", null, mapper.writeValueAsString(Map.of(
                "email", reporter.getEmail(), "password", PASSWORD, "role", "REPORTER")), 200)
                .andExpect(jsonPath("$.role").value("REPORTER"));
        call("POST", "/api/auth/login", null, mapper.writeValueAsString(Map.of(
                "email", reporter.getEmail(), "password", PASSWORD, "role", "COORDINATOR")), 403);
        call("POST", "/api/auth/login/coordinator", null, mapper.writeValueAsString(Map.of(
                "email", "coordinator@example.com", "password", PASSWORD)), 200)
                .andExpect(jsonPath("$.role").value("COORDINATOR"));
        call("POST", "/api/auth/login/technician", null, mapper.writeValueAsString(Map.of(
                "email", "coordinator@example.com", "password", PASSWORD)), 403);
        call("POST", "/api/auth/login/unknown", null, mapper.writeValueAsString(Map.of(
                "email", reporter.getEmail(), "password", PASSWORD)), 400);

        long openIssue = createIssue();
        long assignedIssue = createIssue();
        assign(assignedIssue);
        call("PATCH", "/api/issues/" + openIssue + "/triage", coordinatorToken,
                "{\"priority\":\"CRITICAL\"}", 200);

        call("GET", "/api/dashboard", reporterToken, null, 200)
                .andExpect(jsonPath("$.role").value("REPORTER"))
                .andExpect(jsonPath("$.breakdown.open").value(1))
                .andExpect(jsonPath("$.breakdown.assigned").value(1));
        call("GET", "/api/dashboard", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.role").value("COORDINATOR"))
                .andExpect(jsonPath("$.breakdown.open").value(1))
                .andExpect(jsonPath("$.breakdown.assigned").value(1))
                .andExpect(jsonPath("$.breakdown.criticalActive").value(1));
        call("GET", "/api/dashboard", technicianToken, null, 200)
                .andExpect(jsonPath("$.role").value("TECHNICIAN"))
                .andExpect(jsonPath("$.breakdown.assigned").value(1));
    }

    @Test
    void auditTimestampsSearchFiltersReviewReopenMediaNotificationsAnalyticsAndExport() throws Exception {
        // 1. Estimated severity & audit timestamps on create
        long issueId = json(call("POST", "/api/issues", reporterToken, """
                {"category":"PIPE_LEAK","description":"Main valve burst near school",
                 "address":"Maple Street","latitude":17.39,"longitude":78.49,"estimatedSeverity":"CRITICAL"}
                """, 201)
                .andExpect(jsonPath("$.estimatedSeverity").value("CRITICAL"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty())).get("id").asLong();

        // Coordinator received NEW_ISSUE notification and can query unread-count
        call("GET", "/api/notifications/unread-count", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.unreadCount").value(1));

        // 2. Coordinator review + server-side search/filter on all three role queues
        call("PATCH", "/api/issues/" + issueId + "/review", coordinatorToken,
                "{\"outcome\":\"VERIFIED\",\"note\":\"Confirmed burst via photo check\"}", 200)
                .andExpect(jsonPath("$.reviewOutcome").value("VERIFIED"))
                .andExpect(jsonPath("$.reviewedAt").isNotEmpty());
        call("PATCH", "/api/issues/" + issueId + "/review", reporterToken,
                "{\"outcome\":\"VERIFIED\",\"note\":\"Nope\"}", 403);

        String today = java.time.LocalDate.now().toString();
        call("GET", "/api/issues?search=Maple&category=PIPE_LEAK&from=" + today + "&to=" + today, coordinatorToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(1));
        call("GET", "/api/issues/mine?search=valve&category=PIPE_LEAK&from=" + today + "&to=" + today, reporterToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(1));
        call("GET", "/api/issues?from=2026-12-20&to=2026-12-01", coordinatorToken, null, 400)
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").isString());

        // 3. Media upload (valid PNG + reject non-image + 403 check)
        byte[] png = java.util.Base64.getDecoder().decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5wAAAABJRU5ErkJggg==");
        var pngPart = new org.springframework.mock.web.MockMultipartFile("file", "leak.png", "image/png", png);
        var badPart = new org.springframework.mock.web.MockMultipartFile("file", "bad.svg", "image/svg+xml", "<svg/>".getBytes());

        var uploadResult = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/issues/" + issueId + "/media")
                        .file(pngPart)
                        .param("purpose", "REPORT")
                        .header("Authorization", "Bearer " + reporterToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.purpose").value("REPORT"))
                .andReturn();
        long mediaId = mapper.readTree(uploadResult.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/issues/" + issueId + "/media")
                        .file(badPart)
                        .header("Authorization", "Bearer " + reporterToken))
                .andExpect(status().is(415))
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_MEDIA_TYPE"));

        call("GET", "/api/media/" + mediaId + "/content", otherReporterToken, null, 403);
        mvc.perform(request(HttpMethod.GET, "/api/media/" + mediaId + "/content")
                        .header("Authorization", "Bearer " + reporterToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));

        // 4. Assign, filter technician queue, resolve using internal media URL, reopen, and re-assign
        long workId = assign(issueId);
        call("GET", "/api/work-orders/mine?search=Maple&category=PIPE_LEAK&status=ASSIGNED", technicianToken, null, 200)
                .andExpect(jsonPath("$.totalElements").value(1));

        update(workId, "ACCEPTED", technicianToken, 200);
        call("POST", "/api/work-orders/" + workId + "/resolution", technicianToken,
                "{\"repairNotes\":\"Replaced main valve\",\"evidenceUrl\":\"/api/media/" + mediaId + "/content\"}", 201);

        call("POST", "/api/issues/" + issueId + "/reopen", coordinatorToken,
                "{\"reason\":\"Pressure drop returned overnight\"}", 200)
                .andExpect(jsonPath("$.status").value("REOPENED"))
                .andExpect(jsonPath("$.reopenCount").value(1));

        long reassignedWorkId = assign(issueId);
        assertThat(reassignedWorkId).isEqualTo(workId);

        // 5. Notifications list, mark single read, mark all read
        JsonNode reporterNotifs = json(call("GET", "/api/notifications", reporterToken, null, 200));
        long firstNotifId = reporterNotifs.get("content").get(0).get("id").asLong();
        call("PATCH", "/api/notifications/" + firstNotifId + "/read", otherReporterToken, null, 403);
        call("PATCH", "/api/notifications/" + firstNotifId + "/read", reporterToken, null, 200)
                .andExpect(jsonPath("$.readAt").isNotEmpty());
        call("PATCH", "/api/notifications/read-all", reporterToken, null, 200);
        call("GET", "/api/notifications/unread-count", reporterToken, null, 200)
                .andExpect(jsonPath("$.unreadCount").value(0));

        // 6. Analytics & CSV export
        call("GET", "/api/reports/analytics?category=PIPE_LEAK", coordinatorToken, null, 200)
                .andExpect(jsonPath("$.totalIssues").value(1))
                .andExpect(jsonPath("$.byCategory[0].category").value("PIPE_LEAK"))
                .andExpect(jsonPath("$.locations[0].address").value("Maple Street"));

        mvc.perform(request(HttpMethod.GET, "/api/reports/issues/export?category=PIPE_LEAK")
                        .header("Authorization", "Bearer " + coordinatorToken))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Maple Street")));

        // 7. Auth logout
        call("POST", "/api/auth/logout", reporterToken, null, 200)
                .andExpect(jsonPath("$.message").value("Signed out successfully"));
    }

    private void triageDuplicate(long issue, long canonical, int expected) throws Exception {
        call("PATCH", "/api/issues/" + issue + "/triage", coordinatorToken,
                "{\"duplicateIssueId\":" + canonical + "}", expected);
    }

    private long createIssue() throws Exception {
        return json(call("POST", "/api/issues", reporterToken, ISSUE, 201)).get("id").asLong();
    }

    private long assign(long issue) throws Exception {
        return json(call("POST", "/api/issues/" + issue + "/assignments", coordinatorToken,
                "{\"technicianId\":" + technician.getId() + "}", 201)).get("id").asLong();
    }

    private void update(long work, String state, String token, int expected) throws Exception {
        call("PATCH", "/api/work-orders/" + work + "/status", token,
                "{\"status\":\"" + state + "\"}", expected);
    }

    private User seed(String address, Role role, String hash) {
        User user = new User();
        user.setName(role.name());
        user.setEmail(address);
        user.setPasswordHash(hash);
        user.setRole(role);
        return users.save(user);
    }

    private String login(String address) throws Exception {
        return json(call("POST", "/api/auth/login", null,
                "{\"email\":\"" + address + "\",\"password\":\"" + PASSWORD + "\"}", 200))
                .get("token").asText();
    }

    private JsonNode json(ResultActions result) throws Exception {
        return mapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private ResultActions call(String method, String path, String token, String body,
                               int expectedStatus) throws Exception {
        var builder = request(HttpMethod.valueOf(method), path);
        if (token != null) builder.header("Authorization", "Bearer " + token);
        if (body != null) builder.contentType(MediaType.APPLICATION_JSON).content(body);
        ResultActions result = mvc.perform(builder).andExpect(status().is(expectedStatus));
        if (expectedStatus >= 400) {
            result.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        }
        return result;
    }
}
