package com.ticketmanagement.service;

import com.ticketmanagement.entity.Department;
import com.ticketmanagement.entity.Role;
import com.ticketmanagement.entity.User;

import com.ticketmanagement.repository.DepartmentRepository;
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
@Profile("provision-support")
@RequiredArgsConstructor
public class SupportAccountProvisioner
        implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(
                    SupportAccountProvisioner.class
            );

    private final UserRepository userRepository;

    private final DepartmentRepository departmentRepository;

    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        String enabled =
                System.getenv("SUPPORT_PROVISION_ENABLED");

        if (!"true".equalsIgnoreCase(enabled)) {

            throw new IllegalStateException(
                    "Support provisioning was not explicitly enabled."
            );
        }

        String name =
                requiredEnvironmentVariable(
                        "SUPPORT_PROVISION_NAME"
                ).trim();

        String email =
                requiredEnvironmentVariable(
                        "SUPPORT_PROVISION_EMAIL"
                ).trim().toLowerCase(Locale.ROOT);

        String password =
                requiredEnvironmentVariable(
                        "SUPPORT_PROVISION_PASSWORD"
                );

        if (name.isBlank() || name.length() > 100) {

            throw new IllegalStateException(
                    "Invalid support engineer name."
            );
        }

        if (!email.matches(
                "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
        ) || email.length() > 254) {

            throw new IllegalStateException(
                    "Invalid support engineer email."
            );
        }

        if (password.length() < 12
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new IllegalStateException(
                    "Support password must contain at least "
                            + "12 characters and at most 72 UTF-8 bytes."
            );
        }

        // Never silently promote or overwrite an existing account.

        if (userRepository.existsByEmail(email)) {

            throw new IllegalStateException(
                    "An account with this email already exists. "
                            + "Provisioning aborted."
            );
        }

        Department department = null;

        String departmentId =
                System.getenv(
                        "SUPPORT_PROVISION_DEPARTMENT_ID"
                );

        if (departmentId != null
                && !departmentId.isBlank()) {

            Long id;

            try {

                id = Long.parseLong(
                        departmentId.trim()
                );

            } catch (NumberFormatException exception) {

                throw new IllegalStateException(
                        "Invalid support department ID."
                );
            }

            department = departmentRepository
                    .findById(id)
                    .orElseThrow(() ->
                            new IllegalStateException(
                                    "Support department not found."
                            ));
        }

        User engineer = User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(Role.SUPPORT)
                .department(department)
                .build();

        User saved =
                userRepository.saveAndFlush(engineer);

        log.info(
                "Support account provisioned successfully. "
                        + "Engineer ID: {}",
                saved.getId()
        );

        log.info(
                "Stop the provisioning process and restart "
                        + "the backend using its normal profile."
        );
    }

    private String requiredEnvironmentVariable(
            String variableName) {

        String value =
                System.getenv(variableName);

        if (value == null || value.isBlank()) {

            throw new IllegalStateException(
                    "Missing provisioning environment variable: "
                            + variableName
            );
        }

        return value;
    }
}