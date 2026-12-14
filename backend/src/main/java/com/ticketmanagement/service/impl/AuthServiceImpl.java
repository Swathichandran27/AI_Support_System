package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.AuthRequest;
import com.ticketmanagement.dto.AuthResponse;
import com.ticketmanagement.dto.RegisterRequest;

import com.ticketmanagement.entity.Department;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.User;

import com.ticketmanagement.exception.DuplicateResourceException;
import com.ticketmanagement.exception.ResourceNotFoundException;

import com.ticketmanagement.mapper.DtoMapper;

import com.ticketmanagement.repository.DepartmentRepository;
import com.ticketmanagement.repository.UserRepository;

import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.security.JwtUtil;

import com.ticketmanagement.service.AuthService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final DtoMapper dtoMapper;

    @Override
    public AuthResponse register(RegisterRequest request) {

        // Public registration must never create support accounts.

        if (request.getRole() != Role.EMPLOYEE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Public registration is restricted to employee accounts."
            );
        }

        if (userRepository.existsByEmail(request.getEmail())) {

            throw new DuplicateResourceException(
                    "Email already exists."
            );
        }

        Department department = null;

        if (request.getDepartmentId() != null) {

            department = departmentRepository
                    .findById(request.getDepartmentId())
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "Department not found"
                            ));
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(
                        passwordEncoder.encode(request.getPassword())
                )

                // Never trust the role supplied by the client.
                .role(Role.EMPLOYEE)

                .department(department)
                .build();

        user = userRepository.save(user);

        String token = jwtUtil.generateToken(
                new CustomUserDetails(user)
        );

        return new AuthResponse(
                token,
                dtoMapper.toUserDto(user)
        );
    }

    @Override
    public AuthResponse login(AuthRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.getEmail(),
                                request.getPassword()
                        )
                );

        CustomUserDetails userDetails =
                (CustomUserDetails) authentication.getPrincipal();

        String token = jwtUtil.generateToken(userDetails);

        return new AuthResponse(
                token,
                dtoMapper.toUserDto(userDetails.getUser())
        );
    }
}