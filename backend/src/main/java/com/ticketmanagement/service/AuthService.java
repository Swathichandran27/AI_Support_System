package com.ticketmanagement.service;

import com.ticketmanagement.dto.AuthRequest;
import com.ticketmanagement.dto.AuthResponse;
import com.ticketmanagement.dto.RegisterRequest;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(AuthRequest request);
}
