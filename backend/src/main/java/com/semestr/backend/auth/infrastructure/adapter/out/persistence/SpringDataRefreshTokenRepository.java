package com.semestr.backend.auth.infrastructure.adapter.out.persistence;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpringDataRefreshTokenRepository extends JpaRepository<RefreshTokenJpaEntity, UUID> {

    Optional<RefreshTokenJpaEntity> findByTokenHashAndDeletedAtIsNull(String tokenHash);

    @Modifying
    @Query("""
            update RefreshTokenJpaEntity r
            set r.revoked = true, r.updatedAt = :now
            where r.userId = :userId and r.revoked = false and r.deletedAt is null
            """)
    void revokeAllActiveByUserId(@Param("userId") UUID userId, @Param("now") Instant now);
}
