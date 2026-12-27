package com.securedocs.dto;

import com.securedocs.model.User;

public record AuthResponse(String token, User user) {
}
