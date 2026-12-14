// package com.ticketmanagement.controller;

// import com.ticketmanagement.dto.DeviceHeartbeatResponse;
// import com.ticketmanagement.entity.EndpointDevice;
// import com.ticketmanagement.service.EndpointDeviceService;

// import io.swagger.v3.oas.annotations.Operation;
// import io.swagger.v3.oas.annotations.tags.Tag;

// import lombok.RequiredArgsConstructor;

// import org.springframework.http.CacheControl;
// import org.springframework.http.HttpStatus;
// import org.springframework.http.ResponseEntity;
// import org.springframework.web.bind.annotation.*;
// import org.springframework.web.server.ResponseStatusException;

// @RestController
// @RequestMapping("/api/endpoint-agent")
// @RequiredArgsConstructor
// @Tag(
//         name = "Endpoint Agent",
//         description = "Authenticated endpoint communication"
// )
// public class EndpointAgentController {

//     private final EndpointDeviceService endpointDeviceService;

//     @PostMapping("/heartbeat")
//     @Operation(summary = "Authenticate device and update last seen time")
//     public ResponseEntity<DeviceHeartbeatResponse> heartbeat(

//             @RequestHeader(
//                     value = "X-Device-Id",
//                     required = false
//             ) String deviceId,

//             @RequestHeader(
//                     value = "X-Device-Token",
//                     required = false
//             ) String deviceToken) {

//         try {

//             EndpointDevice device =
//                     endpointDeviceService.authenticateDevice(
//                             deviceId,
//                             deviceToken
//                     );

//             DeviceHeartbeatResponse response =
//                     new DeviceHeartbeatResponse(
//                             device.getDeviceId(),
//                             device.getDeviceName(),
//                             true,
//                             device.getLastSeenAt(),
//                             "Device authenticated successfully."
//                     );

//             return ResponseEntity.ok()
//                     .cacheControl(CacheControl.noStore())
//                     .body(response);

//         } catch (ResponseStatusException exception) {

//             if (exception.getStatusCode().value() == 401) {

//                 return ResponseEntity
//                         .status(HttpStatus.UNAUTHORIZED)
//                         .cacheControl(CacheControl.noStore())
//                         .body(new DeviceHeartbeatResponse(
//                                 null,
//                                 null,
//                                 false,
//                                 null,
//                                 "Invalid or inactive device credentials."
//                         ));
//             }

//             throw exception;
//         }
//     }
// }


package com.ticketmanagement.controller;

import com.ticketmanagement.dto.DeviceHeartbeatResponse;
import com.ticketmanagement.dto.EndpointJobDto;
import com.ticketmanagement.dto.EndpointConsentRequest;
import com.ticketmanagement.dto.EndpointExecutionResultRequest;
import com.ticketmanagement.dto.ExecutionResponseDto;

import com.ticketmanagement.entity.EndpointDevice;
import com.ticketmanagement.service.EndpointDeviceService;
import com.ticketmanagement.service.EndpointExecutionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/endpoint-agent")
@RequiredArgsConstructor
@Tag(
        name = "Endpoint Agent",
        description = "Authenticated endpoint communication"
)
public class EndpointAgentController {

    private final EndpointDeviceService endpointDeviceService;

    private final EndpointExecutionService endpointExecutionService;

    // -------------------------------------------------
    // HEARTBEAT
    // -------------------------------------------------

    @PostMapping("/heartbeat")
    @Operation(
            summary = "Authenticate device and update last seen time"
    )
    public ResponseEntity<DeviceHeartbeatResponse> heartbeat(

            @RequestHeader(
                    value = "X-Device-Id",
                    required = false
            ) String deviceId,

            @RequestHeader(
                    value = "X-Device-Token",
                    required = false
            ) String deviceToken) {

        try {

            EndpointDevice device =
                    endpointDeviceService.authenticateDevice(
                            deviceId,
                            deviceToken
                    );

            DeviceHeartbeatResponse response =
                    new DeviceHeartbeatResponse(
                            device.getDeviceId(),
                            device.getDeviceName(),
                            true,
                            device.getLastSeenAt(),
                            "Device authenticated successfully."
                    );

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException exception) {

            if (exception.getStatusCode().value() == 401) {

                return ResponseEntity
                        .status(HttpStatus.UNAUTHORIZED)
                        .cacheControl(CacheControl.noStore())
                        .body(new DeviceHeartbeatResponse(
                                null,
                                null,
                                false,
                                null,
                                "Invalid or inactive device credentials."
                        ));
            }

            throw exception;
        }
    }

    // -------------------------------------------------
    // POLL FOR JOB
    // -------------------------------------------------

    @PostMapping("/poll")
    @Operation(
            summary = "Retrieve an eligible diagnostic execution job"
    )
    public ResponseEntity<EndpointJobDto> poll(

            @RequestHeader(
                    value = "X-Device-Id",
                    required = false
            ) String deviceId,

            @RequestHeader(
                    value = "X-Device-Token",
                    required = false
            ) String deviceToken) {

        EndpointJobDto response =
                endpointExecutionService.poll(
                        deviceId,
                        deviceToken
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    // -------------------------------------------------
    // RECORD USER CONSENT
    // -------------------------------------------------

    @PostMapping("/consent")
    @Operation(
            summary = "Record local consent and authorize a diagnostic job"
    )
    public ResponseEntity<EndpointJobDto> consent(

            @RequestHeader(
                    value = "X-Device-Id",
                    required = false
            ) String deviceId,

            @RequestHeader(
                    value = "X-Device-Token",
                    required = false
            ) String deviceToken,

            @Valid @RequestBody EndpointConsentRequest request) {

        EndpointJobDto response =
                endpointExecutionService.recordConsent(
                        deviceId,
                        deviceToken,
                        request
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    // -------------------------------------------------
    // SUBMIT EXECUTION RESULT
    // -------------------------------------------------

    @PostMapping("/result")
    @Operation(
            summary = "Submit structured endpoint execution evidence"
    )
    public ResponseEntity<ExecutionResponseDto> submitResult(

            @RequestHeader(
                    value = "X-Device-Id",
                    required = false
            ) String deviceId,

            @RequestHeader(
                    value = "X-Device-Token",
                    required = false
            ) String deviceToken,

            @Valid @RequestBody
            EndpointExecutionResultRequest request) {

        ExecutionResponseDto response =
                endpointExecutionService.submitResult(
                        deviceId,
                        deviceToken,
                        request
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    // -------------------------------------------------
    // HANDLE COMMUNICATION ERRORS
    // -------------------------------------------------

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleEndpointError(
            ResponseStatusException exception) {

        String message =
                exception.getReason() == null
                        ? "Endpoint request could not be processed."
                        : exception.getReason();

        return ResponseEntity
                .status(exception.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "status",
                        exception.getStatusCode().value(),
                        "message",
                        message
                ));
    }
}