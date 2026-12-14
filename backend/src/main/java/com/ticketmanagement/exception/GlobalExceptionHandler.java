// package com.ticketmanagement.exception;

// import org.springframework.http.HttpStatus;
// import org.springframework.http.ResponseEntity;
// import org.springframework.security.access.AccessDeniedException;
// import org.springframework.security.authentication.BadCredentialsException;
// import org.springframework.validation.FieldError;
// import org.springframework.web.bind.MethodArgumentNotValidException;
// import org.springframework.web.bind.annotation.ControllerAdvice;
// import org.springframework.web.bind.annotation.ExceptionHandler;

// import java.time.LocalDateTime;
// import java.util.HashMap;
// import java.util.Map;

// @ControllerAdvice
// public class GlobalExceptionHandler {

//     @ExceptionHandler(ResourceNotFoundException.class)
//     public ResponseEntity<ErrorResponse> handleResourceNotFoundException(ResourceNotFoundException ex) {
//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.NOT_FOUND.value(),
//                 "Not Found",
//                 ex.getMessage(),
//                 null
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.NOT_FOUND);
//     }

//     @ExceptionHandler(DuplicateResourceException.class)
//     public ResponseEntity<ErrorResponse> handleDuplicateResourceException(DuplicateResourceException ex) {
//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.CONFLICT.value(),
//                 "Conflict",
//                 ex.getMessage(),
//                 null
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.CONFLICT);
//     }

//     @ExceptionHandler(BadCredentialsException.class)
//     public ResponseEntity<ErrorResponse> handleBadCredentialsException(BadCredentialsException ex) {
//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.UNAUTHORIZED.value(),
//                 "Unauthorized",
//                 "Invalid email or password",
//                 null
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.UNAUTHORIZED);
//     }

//     @ExceptionHandler(AccessDeniedException.class)
//     public ResponseEntity<ErrorResponse> handleAccessDeniedException(AccessDeniedException ex) {
//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.FORBIDDEN.value(),
//                 "Forbidden",
//                 "You don't have permission to access this resource",
//                 null
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.FORBIDDEN);
//     }

//     @ExceptionHandler(MethodArgumentNotValidException.class)
//     public ResponseEntity<ErrorResponse> handleValidationExceptions(MethodArgumentNotValidException ex) {
//         Map<String, String> errors = new HashMap<>();
//         ex.getBindingResult().getAllErrors().forEach((error) -> {
//             String fieldName = ((FieldError) error).getField();
//             String errorMessage = error.getDefaultMessage();
//             errors.put(fieldName, errorMessage);
//         });

//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.BAD_REQUEST.value(),
//                 "Validation Error",
//                 "Invalid input parameters",
//                 errors
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.BAD_REQUEST);
//     }

//     @ExceptionHandler(Exception.class)
//     public ResponseEntity<ErrorResponse> handleGlobalException(Exception ex) {
//         ErrorResponse errorResponse = new ErrorResponse(
//                 LocalDateTime.now(),
//                 HttpStatus.INTERNAL_SERVER_ERROR.value(),
//                 "Internal Server Error",
//                 ex.getMessage(),
//                 null
//         );
//         return new ResponseEntity<>(errorResponse, HttpStatus.INTERNAL_SERVER_ERROR);
//     }
// }


package com.ticketmanagement.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;

import org.springframework.validation.FieldError;

import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // RESOURCE NOT FOUND

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleResourceNotFoundException(
            ResourceNotFoundException ex) {

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.NOT_FOUND.value(),
                "Not Found",
                ex.getMessage(),
                null
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.NOT_FOUND
        );
    }

    // DUPLICATE RESOURCE

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateResourceException(
            DuplicateResourceException ex) {

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.CONFLICT.value(),
                "Conflict",
                ex.getMessage(),
                null
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.CONFLICT
        );
    }

    // INVALID LOGIN CREDENTIALS

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleBadCredentialsException(
            BadCredentialsException ex) {

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.UNAUTHORIZED.value(),
                "Unauthorized",
                "Invalid email or password",
                null
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.UNAUTHORIZED
        );
    }

    // ACCESS DENIED

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDeniedException(
            AccessDeniedException ex) {

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.FORBIDDEN.value(),
                "Forbidden",
                "You don't have permission to access this resource",
                null
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.FORBIDDEN
        );
    }

    // PRESERVE EXPLICIT HTTP STATUS EXCEPTIONS

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleResponseStatusException(
            ResponseStatusException ex) {

        int statusCode = ex.getStatusCode().value();

        HttpStatus status = HttpStatus.resolve(statusCode);

        String error = status != null
                ? status.getReasonPhrase()
                : "Request Error";

        String message = ex.getReason() != null
                ? ex.getReason()
                : "Request failed.";

        if (ex.getStatusCode().is5xxServerError()) {

            log.error("Server-side request failure", ex);

            message = "An unexpected server error occurred.";
        }

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                statusCode,
                error,
                message,
                null
        );

        return ResponseEntity
                .status(ex.getStatusCode())
                .body(errorResponse);
    }

    // VALIDATION ERRORS

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationExceptions(
            MethodArgumentNotValidException ex) {

        Map<String, String> errors = new HashMap<>();

        ex.getBindingResult()
                .getAllErrors()
                .forEach(error -> {

                    String fieldName =
                            error instanceof FieldError fieldError
                                    ? fieldError.getField()
                                    : error.getObjectName();

                    String errorMessage =
                            error.getDefaultMessage();

                    errors.put(fieldName, errorMessage);
                });

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.BAD_REQUEST.value(),
                "Validation Error",
                "Invalid input parameters",
                errors
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.BAD_REQUEST
        );
    }

    // UNEXPECTED SERVER ERRORS

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGlobalException(
            Exception ex) {

        log.error("Unexpected application error", ex);

        ErrorResponse errorResponse = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                "Internal Server Error",
                "An unexpected server error occurred.",
                null
        );

        return new ResponseEntity<>(
                errorResponse,
                HttpStatus.INTERNAL_SERVER_ERROR
        );
    }
}