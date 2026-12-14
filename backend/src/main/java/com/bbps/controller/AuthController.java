package com.bbps.controller;

import com.bbps.dto.AuthRequest;
import com.bbps.dto.AuthResponse;
import com.bbps.dto.ForgotPasswordRequest;
import com.bbps.exception.BadRequestException;
import com.bbps.exception.ResourceNotFoundException;
import com.bbps.model.AccountStatus;
import com.bbps.model.User;
import com.bbps.repository.UserRepository;
import com.bbps.security.JwtTokenProvider;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtTokenProvider tokenProvider,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/ping")
    public ResponseEntity<Map<String, Object>> ping() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "timestamp", System.currentTimeMillis(),
                "school", "Bluebell Blossom Pre-primary School"
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        String identifier = request.getUsername() != null ? request.getUsername().trim() : "";
        User user = userRepository.findByEmployeeIdOrEmail(identifier, identifier)
                .orElseThrow(() -> {
                    log.warn("Login failed: unknown identifier '{}'", identifier);
                    return new BadRequestException("Invalid credentials");
                });

        if (user.getStatus() != AccountStatus.ACTIVE) {
            log.warn("Login blocked for employeeId={} with status={}", user.getEmployeeId(), user.getStatus());
            throw new BadRequestException("Your account is currently " + user.getStatus() + ". Please contact administrator.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            log.warn("Login failed: invalid password for employeeId={}", user.getEmployeeId());
            throw new BadRequestException("Invalid credentials");
        }

        // Generate token directly without redundant second database lookup
        String jwt = tokenProvider.generateTokenForUsername(user.getEmployeeId(), user.getRole().name());

        List<SimpleGrantedAuthority> authorities = Collections.singletonList(
                new SimpleGrantedAuthority(user.getRole().name())
        );
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                user.getEmployeeId(), null, authorities
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
        MDC.put("userId", user.getEmployeeId());
        log.info("User login succeeded: employeeId={}, role={}", user.getEmployeeId(), user.getRole());

        AuthResponse response = new AuthResponse(
                jwt,
                user.getId(),
                user.getEmployeeId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getDepartment(),
                user.getDesignation(),
                user.getSupervisorEmployeeId(),
                user.getPaidLeaveBalance()
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getCurrentUser(Authentication authentication) {
        if (authentication == null) {
            throw new BadRequestException("Not authenticated");
        }
        User user = userRepository.findByEmployeeId(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + authentication.getName()));

        AuthResponse response = new AuthResponse(
                null,
                user.getId(),
                user.getEmployeeId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getDepartment(),
                user.getDesignation(),
                user.getSupervisorEmployeeId(),
                user.getPaidLeaveBalance()
        );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        User user = userRepository.findByEmployeeIdOrEmail(request.getIdentifier(), request.getIdentifier())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with identifier: " + request.getIdentifier()));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        log.info("Password reset completed for employeeId={}", user.getEmployeeId());

        return ResponseEntity.ok(Map.of("message", "Password has been successfully updated. Please login with your new password."));
    }
}
