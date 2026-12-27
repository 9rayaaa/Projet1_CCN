package com.securedocs.dto;

public record RegisterRequest(String username, String password, String email, String role) {
}
