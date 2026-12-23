package com.semestr.backend.auth.domain.port.out;

import com.semestr.backend.auth.domain.model.GeneratedAccessToken;
import java.util.UUID;

public interface AccessTokenGenerator {

    GeneratedAccessToken generate(UUID userId, String email);
}
