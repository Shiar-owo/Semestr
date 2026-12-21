package com.semestr.backend.auth.domain.port.in;

import com.semestr.backend.auth.domain.model.AuthSessionResult;
import com.semestr.backend.auth.domain.model.RefreshSessionCommand;

public interface RefreshSessionUseCase {

    AuthSessionResult refresh(RefreshSessionCommand command);
}
