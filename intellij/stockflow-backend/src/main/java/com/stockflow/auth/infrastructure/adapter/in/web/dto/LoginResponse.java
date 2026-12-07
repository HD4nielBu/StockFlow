package com.stockflow.auth.infrastructure.adapter.in.web.dto;

import java.util.List;

/** expiresIn en segundos. tokenType siempre "Bearer". */
public record LoginResponse(String accessToken, String tokenType, long expiresIn, String username, List<String> roles) {
}
