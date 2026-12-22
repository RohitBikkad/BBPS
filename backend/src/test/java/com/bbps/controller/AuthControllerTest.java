package com.bbps.controller;

import com.bbps.dto.ChangePasswordRequest;
import com.bbps.dto.ProfileUpdateRequest;
import com.bbps.exception.BadRequestException;
import com.bbps.model.AccountStatus;
import com.bbps.model.Role;
import com.bbps.model.User;
import com.bbps.repository.UserRepository;
import com.bbps.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthController authController;

    private User user;
    private Authentication authentication;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setEmployeeId("EMP100");
        user.setFullName("Original Name");
        user.setEmail("original@example.com");
        user.setPassword("encoded-current-password");
        user.setRole(Role.ROLE_STAFF);
        user.setStatus(AccountStatus.ACTIVE);
        authentication = new UsernamePasswordAuthenticationToken("EMP100", null, List.of());
    }

    @Test
    void updateCurrentUserChangesOnlyEditableProfileFields() {
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setFullName("  Updated Name  ");
        request.setMobileNumber("  555-0100  ");

        var response = authController.updateCurrentUser(authentication, request);

        assertEquals("Updated Name", response.getBody().getFullName());
        assertEquals("555-0100", response.getBody().getMobileNumber());
        assertEquals("original@example.com", response.getBody().getEmail());
        assertEquals(Role.ROLE_STAFF, response.getBody().getRole());
    }

    @Test
    void changePasswordRequiresTheCurrentPassword() {
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "encoded-current-password")).thenReturn(false);
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("wrong-password");
        request.setNewPassword("new-password");

        assertThrows(BadRequestException.class, () -> authController.changePassword(authentication, request));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changePasswordStoresOnlyAnEncodedPassword() {
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("current-password", "encoded-current-password")).thenReturn(true);
        when(passwordEncoder.encode("new-password")).thenReturn("encoded-new-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("current-password");
        request.setNewPassword("new-password");

        authController.changePassword(authentication, request);

        assertEquals("encoded-new-password", user.getPassword());
        assertEquals(1, user.getTokenVersion());
        verify(passwordEncoder).encode("new-password");
    }
}
