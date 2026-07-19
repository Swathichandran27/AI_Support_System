package com.ticketmanagement.service;

import com.ticketmanagement.dto.UserDto;

public interface UserService {
    UserDto getCurrentUser();
    UserDto getUserById(Long id);
    UserDto updateUser(Long id, UserDto userDto);
}
