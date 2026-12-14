// package com.ticketmanagement.service;

// import com.ticketmanagement.dto.DeviceRegistrationRequest;
// import com.ticketmanagement.dto.DeviceRegistrationResponse;
// import com.ticketmanagement.dto.EndpointDeviceDto;
// import com.ticketmanagement.entity.EndpointDevice;
// import com.ticketmanagement.entity.Role;
// import com.ticketmanagement.entity.User;
// import com.ticketmanagement.repository.EndpointDeviceRepository;
// import com.ticketmanagement.repository.UserRepository;
// import com.ticketmanagement.security.CustomUserDetails;

// import lombok.RequiredArgsConstructor;

// import org.springframework.http.HttpStatus;
// import org.springframework.security.core.Authentication;
// import org.springframework.security.core.context.SecurityContextHolder;
// import org.springframework.security.crypto.password.PasswordEncoder;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;
// import org.springframework.web.server.ResponseStatusException;

// import java.security.SecureRandom;
// import java.time.LocalDateTime;
// import java.util.Base64;
// import java.util.List;
// import java.util.UUID;
// import java.util.stream.Collectors;

// @Service
// @RequiredArgsConstructor
// public class EndpointDeviceService {

//     private final EndpointDeviceRepository deviceRepository;
//     private final UserRepository userRepository;
//     private final PasswordEncoder passwordEncoder;

//     private static final SecureRandom SECURE_RANDOM =
//             new SecureRandom();

//     // Identify the employee using existing JWT authentication.
//     private User getCurrentEmployee() {

//         Authentication authentication =
//                 SecurityContextHolder.getContext()
//                         .getAuthentication();

//         if (authentication == null
//                 || !authentication.isAuthenticated()
//                 || !(authentication.getPrincipal()
//                 instanceof CustomUserDetails)) {

//             throw new ResponseStatusException(
//                     HttpStatus.UNAUTHORIZED,
//                     "Authentication required."
//             );
//         }

//         CustomUserDetails userDetails =
//                 (CustomUserDetails) authentication.getPrincipal();

//         User user = userRepository
//                 .findById(userDetails.getUser().getId())
//                 .orElseThrow(() -> new ResponseStatusException(
//                         HttpStatus.UNAUTHORIZED,
//                         "Authenticated user not found."
//                 ));

//         if (user.getRole() != Role.EMPLOYEE) {
//             throw new ResponseStatusException(
//                     HttpStatus.FORBIDDEN,
//                     "Only employees can register endpoint devices."
//             );
//         }

//         return user;
//     }

//     // Generate a cryptographically secure device credential.
//     private String generateDeviceToken() {

//         byte[] randomBytes = new byte[32];

//         SECURE_RANDOM.nextBytes(randomBytes);

//         return Base64.getUrlEncoder()
//                 .withoutPadding()
//                 .encodeToString(randomBytes);
//     }

//     // Register a new endpoint device.
//     @Transactional
//     public DeviceRegistrationResponse registerDevice(
//             DeviceRegistrationRequest request) {

//         User employee = getCurrentEmployee();

//         String deviceName = request.getDeviceName().trim();

//         String operatingSystem =
//                 request.getOperatingSystem().trim();

//         if (!operatingSystem.equalsIgnoreCase("Windows")) {
//             throw new ResponseStatusException(
//                     HttpStatus.BAD_REQUEST,
//                     "Only Windows endpoint devices are currently supported."
//             );
//         }

//         String deviceId = UUID.randomUUID().toString();

//         String deviceToken = generateDeviceToken();

//         String tokenHash =
//                 passwordEncoder.encode(deviceToken);

//         EndpointDevice device = EndpointDevice.builder()
//                 .deviceId(deviceId)
//                 .deviceName(deviceName)
//                 .operatingSystem("Windows")
//                 .user(employee)
//                 .deviceTokenHash(tokenHash)
//                 .active(true)
//                 .build();

//         deviceRepository.save(device);

//         return new DeviceRegistrationResponse(
//                 device.getDeviceId(),
//                 device.getDeviceName(),
//                 device.getOperatingSystem(),
//                 deviceToken,
//                 device.isActive(),
//                 "Endpoint device registered successfully."
//         );
//     }

//     // Retrieve devices belonging to the authenticated employee.
//     @Transactional(readOnly = true)
//     public List<EndpointDeviceDto> getMyDevices() {

//         User employee = getCurrentEmployee();

//         return deviceRepository
//                 .findByUser_IdOrderByRegisteredAtDesc(
//                         employee.getId()
//                 )
//                 .stream()
//                 .map(this::toDto)
//                 .collect(Collectors.toList());
//     }

//     // Revoke a device belonging to the authenticated employee.
//     @Transactional
//     public EndpointDeviceDto deactivateDevice(String deviceId) {

//         User employee = getCurrentEmployee();

//         EndpointDevice device = deviceRepository
//                 .findByDeviceIdAndUser_Id(
//                         deviceId,
//                         employee.getId()
//                 )
//                 .orElseThrow(() -> new ResponseStatusException(
//                         HttpStatus.NOT_FOUND,
//                         "Endpoint device not found."
//                 ));

//         device.setActive(false);

//         deviceRepository.save(device);

//         return toDto(device);
//     }

//     // Authenticate an endpoint using its unique credentials.
//     // This method will be used by the future execution APIs.
//     @Transactional
//     public EndpointDevice authenticateDevice(
//             String deviceId,
//             String deviceToken) {

//         if (deviceId == null
//                 || deviceId.length() != 36
//                 || deviceToken == null
//                 || !deviceToken.matches("[A-Za-z0-9_-]{43}")) {

//             throw invalidDeviceCredentials();
//         }

//         EndpointDevice device = deviceRepository
//                 .findByDeviceId(deviceId)
//                 .orElseThrow(this::invalidDeviceCredentials);

//         if (!device.isActive()
//                 || !passwordEncoder.matches(
//                         deviceToken,
//                         device.getDeviceTokenHash()
//                 )) {

//             throw invalidDeviceCredentials();
//         }

//         device.setLastSeenAt(LocalDateTime.now());

//         return deviceRepository.save(device);
//     }

//     private ResponseStatusException invalidDeviceCredentials() {

//         return new ResponseStatusException(
//                 HttpStatus.UNAUTHORIZED,
//                 "Invalid or inactive endpoint device credentials."
//         );
//     }

//     // Convert entity to a safe response without credentials.
//     private EndpointDeviceDto toDto(EndpointDevice device) {

//         return new EndpointDeviceDto(
//                 device.getDeviceId(),
//                 device.getDeviceName(),
//                 device.getOperatingSystem(),
//                 device.isActive(),
//                 device.getRegisteredAt(),
//                 device.getLastSeenAt()
//         );
//     }
// }

package com.ticketmanagement.service;

import com.ticketmanagement.dto.DeviceRegistrationRequest;
import com.ticketmanagement.dto.DeviceRegistrationResponse;
import com.ticketmanagement.dto.EndpointDeviceDto;
import com.ticketmanagement.entity.EndpointDevice;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.repository.EndpointDeviceRepository;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.security.CustomUserDetails;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EndpointDeviceService {

    private final EndpointDeviceRepository deviceRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private static final SecureRandom SECURE_RANDOM =
            new SecureRandom();

    // Identify the employee using JWT authentication.

    private User getCurrentEmployee() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                instanceof CustomUserDetails)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required."
            );
        }

        CustomUserDetails userDetails =
                (CustomUserDetails) authentication.getPrincipal();

        User user = userRepository
                .findById(userDetails.getUser().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found."
                ));

        if (user.getRole() != Role.EMPLOYEE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only employees can manage endpoint devices."
            );
        }

        return user;
    }

    // Generate a cryptographically secure device credential.

    private String generateDeviceToken() {

        byte[] randomBytes = new byte[32];

        SECURE_RANDOM.nextBytes(randomBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
    }

    // Register a new endpoint device.

    @Transactional
    public DeviceRegistrationResponse registerDevice(
            DeviceRegistrationRequest request) {

        User employee = getCurrentEmployee();

        String deviceName =
                request.getDeviceName().trim();

        String operatingSystem =
                request.getOperatingSystem().trim();

        if (!operatingSystem.equalsIgnoreCase("Windows")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only Windows endpoint devices are currently supported."
            );
        }

        String deviceId = UUID.randomUUID().toString();

        String deviceToken = generateDeviceToken();

        String tokenHash =
                passwordEncoder.encode(deviceToken);

        EndpointDevice device = EndpointDevice.builder()
                .deviceId(deviceId)
                .deviceName(deviceName)
                .operatingSystem("Windows")
                .user(employee)
                .deviceTokenHash(tokenHash)
                .active(true)
                .build();

        deviceRepository.save(device);

        return new DeviceRegistrationResponse(
                device.getDeviceId(),
                device.getDeviceName(),
                device.getOperatingSystem(),
                deviceToken,
                device.isActive(),
                "Endpoint device registered successfully."
        );
    }

    // Retrieve devices belonging to the authenticated employee.

    @Transactional(readOnly = true)
    public List<EndpointDeviceDto> getMyDevices() {

        User employee = getCurrentEmployee();

        return deviceRepository
                .findByUser_IdOrderByRegisteredAtDesc(
                        employee.getId()
                )
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // Revoke an owned endpoint device using database locking.

    @Transactional
    public EndpointDeviceDto deactivateDevice(String deviceId) {

        User employee = getCurrentEmployee();

        EndpointDevice device = deviceRepository
                .findByDeviceIdForUpdate(deviceId)
                .filter(d -> d.getUser().getId()
                        .equals(employee.getId()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Endpoint device not found."
                ));

        device.setActive(false);

        deviceRepository.save(device);

        return toDto(device);
    }

    // Authenticate an endpoint using its unique credentials.
    // Lock the device during authentication.

    @Transactional
    public EndpointDevice authenticateDevice(
            String deviceId,
            String deviceToken) {

        if (deviceId == null
                || deviceId.length() != 36
                || deviceToken == null
                || !deviceToken.matches("[A-Za-z0-9_-]{43}")) {

            throw invalidDeviceCredentials();
        }

        EndpointDevice device = deviceRepository
                .findByDeviceIdForUpdate(deviceId)
                .orElseThrow(this::invalidDeviceCredentials);

        if (!device.isActive()
                || !passwordEncoder.matches(
                        deviceToken,
                        device.getDeviceTokenHash()
                )) {

            throw invalidDeviceCredentials();
        }

        // Confirm that the device owner is still an employee.

        if (device.getUser().getRole() != Role.EMPLOYEE
                || !device.getUser().isActive()) {

            throw invalidDeviceCredentials();
        }

        device.setLastSeenAt(LocalDateTime.now());

        return deviceRepository.save(device);
    }

    private ResponseStatusException invalidDeviceCredentials() {

        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid or inactive endpoint device credentials."
        );
    }

    // Convert entity to a safe response without credentials.

    private EndpointDeviceDto toDto(EndpointDevice device) {

        return new EndpointDeviceDto(
                device.getDeviceId(),
                device.getDeviceName(),
                device.getOperatingSystem(),
                device.isActive(),
                device.getRegisteredAt(),
                device.getLastSeenAt()
        );
    }
}
