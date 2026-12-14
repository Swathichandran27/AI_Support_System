// package com.ticketmanagement.service.impl;

// import com.ticketmanagement.dto.UserDto;
// import com.ticketmanagement.entity.User;
// import com.ticketmanagement.exception.ResourceNotFoundException;
// import com.ticketmanagement.mapper.DtoMapper;
// import com.ticketmanagement.repository.UserRepository;
// import com.ticketmanagement.security.CustomUserDetails;
// import com.ticketmanagement.service.UserService;
// import lombok.RequiredArgsConstructor;
// import org.springframework.security.core.Authentication;
// import org.springframework.security.core.context.SecurityContextHolder;
// import org.springframework.stereotype.Service;

// @Service
// @RequiredArgsConstructor
// public class UserServiceImpl implements UserService {

//     private final UserRepository userRepository;
//     private final DtoMapper dtoMapper;

//     @Override
//     public UserDto getCurrentUser() {
//         Authentication auth = SecurityContextHolder.getContext().getAuthentication();
//         String email = auth.getName();
//         User user = userRepository.findByEmail(email)
//                 .orElseThrow(() -> new ResourceNotFoundException("User not found"));
//         return dtoMapper.toUserDto(user);
//     }

//     @Override
//     public UserDto getUserById(Long id) {
//         User user = userRepository.findById(id)
//                 .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
//         return dtoMapper.toUserDto(user);
//     }

//     @Override
//     public UserDto updateUser(Long id, UserDto userDto) {
//         User user = userRepository.findById(id)
//                 .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        
//         user.setName(userDto.getName());
//         // we omit email updating for simplicity, or handle it with duplication checks
        
//         user = userRepository.save(user);
//         return dtoMapper.toUserDto(user);
//     }
// }


package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.UserDto;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final DtoMapper dtoMapper;

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                instanceof CustomUserDetails)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getCurrentUser() {

        return dtoMapper.toUserDto(getAuthenticatedUser());
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUserById(Long id) {

        getAuthenticatedUser();

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with id: " + id
                        ));

        return dtoMapper.toUserDto(user);
    }

    @Override
    @Transactional
    public UserDto updateUser(Long id, UserDto userDto) {

        User currentUser = getAuthenticatedUser();

        // Users can update only their own profile.
        if (!currentUser.getId().equals(id)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can update only your own profile"
            );
        }

        if (userDto == null
                || userDto.getName() == null
                || userDto.getName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name cannot be empty"
            );
        }

        String name = userDto.getName().trim();

        if (name.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name cannot exceed 100 characters"
            );
        }

        // Only the display name can be updated.
        // Role, email, password and department remain unchanged.
        currentUser.setName(name);

        User savedUser = userRepository.save(currentUser);

        return dtoMapper.toUserDto(savedUser);
    }
}