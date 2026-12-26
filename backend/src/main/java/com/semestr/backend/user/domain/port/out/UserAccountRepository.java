package com.semestr.backend.user.domain.port.out;

import com.semestr.backend.user.domain.model.UserAccount;
import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository {

    boolean existsActiveByEmail(String normalizedEmail);

    Optional<UserAccount> findActiveByEmail(String normalizedEmail);

    Optional<UserAccount> findActiveById(UUID id);

    Optional<UserAccount> findActiveByCalendarTokenHash(String calendarTokenHash);

    UserAccount save(UserAccount userAccount);
}
