package com.sample.AquaSentinel.controllers;

import java.util.LinkedHashMap;
import java.util.Map;
import jakarta.validation.ConstraintViolationException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.sample.AquaSentinel.services.BadRequestException;
import com.sample.AquaSentinel.services.ConflictException;
import com.sample.AquaSentinel.services.ForbiddenOperationException;
import com.sample.AquaSentinel.services.ResourceNotFoundException;
import com.sample.AquaSentinel.services.UnauthorizedException;
import com.sample.AquaSentinel.services.UnprocessableEntityException;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<Object> handleConstraints(ConstraintViolationException exception,
                                                    WebRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "One or more fields are invalid");
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getConstraintViolations().forEach(violation ->
                errors.putIfAbsent(violation.getPropertyPath().toString(), violation.getMessage()));
        problem.setProperty("errors", errors);
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler({BadRequestException.class, ConflictException.class,
            ForbiddenOperationException.class, ResourceNotFoundException.class,
            UnauthorizedException.class, UnprocessableEntityException.class})
    public ResponseEntity<Object> handleBusinessException(RuntimeException exception,
                                                         WebRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;
        if (exception instanceof ConflictException) status = HttpStatus.CONFLICT;
        else if (exception instanceof ForbiddenOperationException) status = HttpStatus.FORBIDDEN;
        else if (exception instanceof ResourceNotFoundException) status = HttpStatus.NOT_FOUND;
        else if (exception instanceof UnauthorizedException) status = HttpStatus.UNAUTHORIZED;
        else if (exception instanceof UnprocessableEntityException) status = HttpStatus.valueOf(422);

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, exception.getMessage());
        return handleExceptionInternal(exception, problem, new HttpHeaders(), status, request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> handleConflict(DataIntegrityViolationException exception,
                                                WebRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "The operation conflicts with existing data");
        return handleExceptionInternal(exception, problem, new HttpHeaders(),
                HttpStatus.CONFLICT, request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status,
                "One or more fields are invalid");
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors().forEach(error ->
                errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        problem.setProperty("errors", errors);
        return handleExceptionInternal(exception, problem, headers, status, request);
    }
}
