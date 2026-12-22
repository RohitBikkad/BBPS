package com.bbps.service;

import com.bbps.dto.StaffDto;
import com.bbps.exception.BadRequestException;
import com.bbps.model.AccountStatus;
import com.bbps.model.Role;
import com.bbps.model.User;
import com.bbps.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class StaffServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private StaffService staffService;

    @Test
    void createStaffRequiresUniqueInitialPassword() {
        StaffDto dto = new StaffDto();
        dto.setPassword(" ");

        assertThrows(BadRequestException.class, () -> staffService.createStaff(dto));
        verify(userRepository, never()).save(any(User.class));
        verify(passwordEncoder, never()).encode(any(String.class));
    }

    @Test
    void createStaffEncodesProvidedInitialPassword() {
        StaffDto dto = new StaffDto();
        dto.setEmployeeId("EMP100");
        dto.setFullName("New Staff");
        dto.setEmail("new.staff@example.com");
        dto.setPassword("unique-pass-1");
        when(userRepository.existsByEmployeeId(dto.getEmployeeId())).thenReturn(false);
        when(userRepository.existsByEmail(dto.getEmail())).thenReturn(false);
        when(passwordEncoder.encode(dto.getPassword())).thenReturn("encoded-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setRole(Role.ROLE_STAFF);
            saved.setStatus(AccountStatus.ACTIVE);
            return saved;
        });

        staffService.createStaff(dto);

        verify(passwordEncoder).encode("unique-pass-1");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void removeStaffArchivesInactiveAccountAndInvalidatesTokens() {
        User user = new User();
        user.setEmployeeId("EMP100");
        user.setStatus(AccountStatus.INACTIVE);
        user.setTokenVersion(3);
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        staffService.removeStaff("EMP100");

        assertEquals(AccountStatus.REMOVED, user.getStatus());
        assertEquals(4, user.getTokenVersion());
        verify(userRepository).save(user);
        verify(userRepository, never()).delete(any(User.class));
    }

    @Test
    void removeStaffRejectsAccountsThatAreNotInactive() {
        User user = new User();
        user.setEmployeeId("EMP100");
        user.setStatus(AccountStatus.ACTIVE);
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));

        assertThrows(BadRequestException.class, () -> staffService.removeStaff("EMP100"));

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void statusEndpointCannotSetRemovedDirectly() {
        User user = new User();
        user.setEmployeeId("EMP100");
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));

        assertThrows(BadRequestException.class,
                () -> staffService.toggleStatus("EMP100", AccountStatus.REMOVED));

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void toggleStatusRestoresRemovedAccount() {
        User user = new User();
        user.setEmployeeId("EMP100");
        user.setStatus(AccountStatus.REMOVED);
        when(userRepository.findByEmployeeId("EMP100")).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        staffService.toggleStatus("EMP100", AccountStatus.ACTIVE);

        assertEquals(AccountStatus.ACTIVE, user.getStatus());
        verify(userRepository).save(user);
    }
}
