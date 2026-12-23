package com.semestr.backend.auth.domain.port.in;

import com.semestr.backend.auth.domain.model.RegisterCommand;
import com.semestr.backend.auth.domain.model.RegisteredUserResult;

public interface RegisterUserUseCase {

    RegisteredUserResult register(RegisterCommand command);
}
