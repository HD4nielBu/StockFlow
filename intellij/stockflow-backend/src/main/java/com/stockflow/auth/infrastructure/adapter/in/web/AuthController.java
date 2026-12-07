package com.stockflow.auth.infrastructure.adapter.in.web;

import com.stockflow.auth.application.service.AuthService;
import com.stockflow.auth.infrastructure.adapter.in.web.dto.LoginRequest;
import com.stockflow.auth.infrastructure.adapter.in.web.dto.LoginResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** POST /api/auth/login: público. Es el ÚNICO endpoint que recibe la contraseña. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        var token = authService.login(request.username(), request.password());
        return new LoginResponse(token.accessToken(), "Bearer", token.expiresIn(), token.username(), token.roles());
    }
}
