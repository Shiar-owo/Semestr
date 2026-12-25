package com.semestr.backend.user.application;

import com.semestr.backend.shared.domain.ResourceNotFoundException;
import com.semestr.backend.user.domain.model.UpdateUserProfileCommand;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.model.UserProfile;
import com.semestr.backend.user.domain.port.in.GetUserProfileUseCase;
import com.semestr.backend.user.domain.port.in.UpdateUserProfileUseCase;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserProfileService implements GetUserProfileUseCase, UpdateUserProfileUseCase {

    private static final Logger log = LoggerFactory.getLogger(UserProfileService.class);

    private final UserAccountRepository userAccountRepository;
    private final Clock clock;

    public UserProfileService(UserAccountRepository userAccountRepository, Clock clock) {
        this.userAccountRepository = userAccountRepository;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfile getProfile(UUID userId) {
        return userAccountRepository.findActiveById(userId)
                .map(UserProfile::from)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el usuario"));
    }

    @Override
    @Transactional
    public UserProfile updateProfile(UpdateUserProfileCommand command) {
        UserAccount current = userAccountRepository.findActiveById(command.userId())
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el usuario"));

        if (!command.hasChanges()) {
            return UserProfile.from(current);
        }

        UserAccount updated = current.updateProfile(command, Instant.now(clock));
        UserAccount saved = userAccountRepository.save(updated);

        log.info(
                "user_profile_update_success userId={} changedFields={} timezone={} dateFormat={} educationLevel={}",
                saved.id(),
                command.providedFieldNames(),
                saved.timezone(),
                saved.dateFormat(),
                saved.educationLevel()
        );

        return UserProfile.from(saved);
    }
}
