package com.semestr.backend.auth.domain.port.out;

import com.semestr.backend.auth.domain.model.RefreshTokenRecord;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository {

    RefreshTokenRecord save(RefreshTokenRecord token);

    Optional<RefreshTokenRecord> findByTokenHash(String tokenHash);

    void revokeAllActiveByUserId(UUID userId, Instant now);
}
