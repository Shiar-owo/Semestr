package com.semestr.backend.auth.domain.port.in;

import com.semestr.backend.auth.domain.model.AuthSessionResult;
import com.semestr.backend.auth.domain.model.LoginCommand;

public interface LoginUseCase {

    AuthSessionResult login(LoginCommand command);
}
