package com.semestr.backend.auth.domain.port.in;

import com.semestr.backend.auth.domain.model.LogoutCommand;

public interface LogoutUseCase {

    void logout(LogoutCommand command);
}
