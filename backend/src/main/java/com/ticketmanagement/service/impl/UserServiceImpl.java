package com.ticketmanagement.service.impl;

import com.ticketmanagement.dto.UserDto;
import com.ticketmanagement.entity.User;
import com.ticketmanagement.exception.ResourceNotFoundException;
import com.ticketmanagement.mapper.DtoMapper;
import com.ticketmanagement.repository.UserRepository;
import com.ticketmanagement.security.CustomUserDetails;
import com.ticketmanagement.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final DtoMapper dtoMapper;

    @Override
    public UserDto getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return dtoMapper.toUserDto(user);
    }

    @Override
    public UserDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return dtoMapper.toUserDto(user);
    }

    @Override
    public UserDto updateUser(Long id, UserDto userDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        
        user.setName(userDto.getName());
        // we omit email updating for simplicity, or handle it with duplication checks
        
        user = userRepository.save(user);
        return dtoMapper.toUserDto(user);
    }
}
