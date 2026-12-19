package com.sample.AquaSentinel.controllers;

import java.util.LinkedHashMap;
import java.util.Map;
import jakarta.validation.ConstraintViolationException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.sample.AquaSentinel.services.BadRequestException;
import com.sample.AquaSentinel.services.ConflictException;
import com.sample.AquaSentinel.services.ForbiddenOperationException;
import com.sample.AquaSentinel.services.PayloadTooLargeException;
import com.sample.AquaSentinel.services.ResourceNotFoundException;
import com.sample.AquaSentinel.services.UnauthorizedException;
import com.sample.AquaSentinel.services.UnprocessableEntityException;
import com.sample.AquaSentinel.services.UnsupportedMediaTypeException;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<Object> handleConstraints(ConstraintViolationException exception,
                                                    WebRequest request) {
        ProblemDetail problem = problem(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "One or more fields are invalid");
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getConstraintViolations().forEach(violation ->
                errors.putIfAbsent(violation.getPropertyPath().toString(), violation.getMessage()));
        if (!errors.isEmpty()) {
            problem.setProperty("errors", errors);
        }
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Object> handleTypeMismatch(MethodArgumentTypeMismatchException exception,
                                                     WebRequest request) {
        String field = exception.getName();
        ProblemDetail problem = problem(HttpStatus.BAD_REQUEST, "BAD_REQUEST",
                "Invalid value for parameter '" + field + "'");
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler({BadRequestException.class, ConflictException.class,
            ForbiddenOperationException.class, ResourceNotFoundException.class,
            UnauthorizedException.class, UnprocessableEntityException.class,
            PayloadTooLargeException.class, UnsupportedMediaTypeException.class})
    public ResponseEntity<Object> handleBusinessException(RuntimeException exception,
                                                          WebRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;
        String code = "BAD_REQUEST";
        if (exception instanceof ConflictException) {
            status = HttpStatus.CONFLICT;
            code = "CONFLICT";
        } else if (exception instanceof ForbiddenOperationException) {
            status = HttpStatus.FORBIDDEN;
            code = "FORBIDDEN";
        } else if (exception instanceof ResourceNotFoundException) {
            status = HttpStatus.NOT_FOUND;
            code = "NOT_FOUND";
        } else if (exception instanceof UnauthorizedException) {
            status = HttpStatus.UNAUTHORIZED;
            code = "UNAUTHORIZED";
        } else if (exception instanceof UnprocessableEntityException) {
            status = HttpStatus.valueOf(422);
            code = "UNPROCESSABLE_ENTITY";
        } else if (exception instanceof PayloadTooLargeException) {
            status = HttpStatus.valueOf(413);
            code = "PAYLOAD_TOO_LARGE";
        } else if (exception instanceof UnsupportedMediaTypeException) {
            status = HttpStatus.valueOf(415);
            code = "UNSUPPORTED_MEDIA_TYPE";
        }

        ProblemDetail problem = problem(status, code, exception.getMessage());
        return handleExceptionInternal(exception, problem, new HttpHeaders(), status, request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Object> handleAccessDenied(AccessDeniedException exception,
                                                     WebRequest request) {
        ProblemDetail problem = problem(HttpStatus.FORBIDDEN, "FORBIDDEN",
                "Your role cannot perform this action");
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.FORBIDDEN, request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> handleConflict(DataIntegrityViolationException exception,
                                                 WebRequest request) {
        ProblemDetail problem = problem(HttpStatus.CONFLICT, "CONFLICT",
                "The operation conflicts with existing data");
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> handleUnexpected(Exception exception, WebRequest request) {
        log.error("Unhandled request error", exception);
        ProblemDetail problem = problem(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "An unexpected error occurred. Please try again.");
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.INTERNAL_SERVER_ERROR, request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = problem(status, "VALIDATION_ERROR",
                "One or more fields are invalid");
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        if (!errors.isEmpty()) {
            problem.setProperty("errors", errors);
        }
        return handleExceptionInternal(exception, problem, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, statusCode, request);
        if (response != null && response.getBody() instanceof ProblemDetail detail) {
            Map<String, Object> props = detail.getProperties();
            if (props == null || !props.containsKey("code")) {
                detail.setProperty("code", defaultCode(statusCode));
            }
            if (props == null || !props.containsKey("message")) {
                detail.setProperty("message", detail.getDetail() != null ? detail.getDetail() : detail.getTitle());
            }
        }
        return response;
    }

    private ProblemDetail problem(HttpStatusCode status, String code, String message) {
        ProblemDetail detail = ProblemDetail.forStatusAndDetail(status, message);
        detail.setProperty("code", code);
        detail.setProperty("message", message);
        return detail;
    }

    private String defaultCode(HttpStatusCode statusCode) {
        int value = statusCode.value();
        return switch (value) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHORIZED";
            case 403 -> "FORBIDDEN";
            case 404 -> "NOT_FOUND";
            case 409 -> "CONFLICT";
            case 413 -> "PAYLOAD_TOO_LARGE";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            case 422 -> "UNPROCESSABLE_ENTITY";
            default -> value >= 500 ? "INTERNAL_ERROR" : "HTTP_" + value;
        };
    }
}
