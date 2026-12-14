package com.ticketmanagement.service;

import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Component
@Profile("provision-admin")
@RequiredArgsConstructor
public class AdminAccountProvisioner
        implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(
                    AdminAccountProvisioner.class
            );

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        if (!"true".equalsIgnoreCase(
                System.getenv("ADMIN_PROVISION_ENABLED"))) {

            throw new IllegalStateException(
                    "Admin provisioning is not enabled."
            );
        }

        if (userRepository.existsByRole(Role.ADMIN)) {

            throw new IllegalStateException(
                    "An administrator already exists."
            );
        }

        String name = required("ADMIN_PROVISION_NAME")
                .trim();

        String email = required("ADMIN_PROVISION_EMAIL")
                .trim()
                .toLowerCase(Locale.ROOT);

        String password =
                required("ADMIN_PROVISION_PASSWORD");

        if (name.isBlank() || name.length() > 100) {

            throw new IllegalStateException(
                    "Invalid administrator name."
            );
        }

        if (email.length() > 254
                || !email.matches(
                        "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new IllegalStateException(
                    "Invalid administrator email."
            );
        }

        if (password.length() < 12
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new IllegalStateException(
                    "Password must contain at least "
                    + "12 characters and at most "
                    + "72 UTF-8 bytes."
            );
        }

        if (userRepository.existsByEmail(email)) {

            throw new IllegalStateException(
                    "Email already belongs to an account."
            );
        }

        User admin = User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.ADMIN)
                .remediationApprovalEnabled(false)
                .build();

        User saved = userRepository.saveAndFlush(admin);

        log.info(
                "Administrator provisioned successfully. ID: {}",
                saved.getId()
        );

        log.info(
                "Restart the backend using its normal profile."
        );
    }

    private String required(String variableName) {

        String value = System.getenv(variableName);

        if (value == null || value.isBlank()) {

            throw new IllegalStateException(
                    "Missing environment variable: "
                    + variableName
            );
        }

        return value;
    }
}