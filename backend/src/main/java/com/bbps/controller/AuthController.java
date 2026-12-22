package com.bbps.controller;

import com.bbps.dto.AuthRequest;
import com.bbps.dto.AuthResponse;
import com.bbps.dto.ChangePasswordRequest;
import com.bbps.dto.ProfileUpdateRequest;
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
        String jwt = tokenProvider.generateTokenForUsername(
                user.getEmployeeId(), user.getRole().name(), user.getTokenVersion());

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
                user.getMobileNumber(),
                user.getJoiningDate(),
                user.getSupervisorEmployeeId(),
                user.getPaidLeaveBalance()
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> getCurrentUser(Authentication authentication) {
        return ResponseEntity.ok(toAuthResponse(getAuthenticatedUser(authentication), null));
    }

    @PutMapping("/me")
    public ResponseEntity<AuthResponse> updateCurrentUser(Authentication authentication,
                                                          @Valid @RequestBody ProfileUpdateRequest request) {
        User user = getAuthenticatedUser(authentication);
        user.setFullName(request.getFullName().trim());
        String mobileNumber = request.getMobileNumber();
        user.setMobileNumber(mobileNumber == null || mobileNumber.isBlank() ? null : mobileNumber.trim());
        return ResponseEntity.ok(toAuthResponse(userRepository.save(user), null));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(Authentication authentication,
                                                              @Valid @RequestBody ChangePasswordRequest request) {
        User user = getAuthenticatedUser(authentication);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.invalidateTokens();
        userRepository.save(user);
        log.info("Password changed by user employeeId={}", user.getEmployeeId());
        return ResponseEntity.ok(Map.of("message", "Password changed successfully."));
    }

    private User getAuthenticatedUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new BadRequestException("Not authenticated");
        }
        String employeeId = authentication.getName();
        return userRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + employeeId));
    }

    private AuthResponse toAuthResponse(User user, String token) {
        return new AuthResponse(
                token,
                user.getId(),
                user.getEmployeeId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getDepartment(),
                user.getDesignation(),
                user.getMobileNumber(),
                user.getJoiningDate(),
                user.getSupervisorEmployeeId(),
                user.getPaidLeaveBalance()
        );
    }
}
