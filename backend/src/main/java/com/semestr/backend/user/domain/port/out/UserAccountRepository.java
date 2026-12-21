package com.semestr.backend.user.domain.port.out;

import com.semestr.backend.user.domain.model.UserAccount;

public interface UserAccountRepository {

    boolean existsActiveByEmail(String normalizedEmail);

    UserAccount save(UserAccount userAccount);
}
