package com.semestr.backend.auth.infrastructure.adapter.out.persistence;

import com.semestr.backend.auth.domain.model.RefreshTokenRecord;
import com.semestr.backend.auth.domain.port.out.RefreshTokenRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

@Repository
class RefreshTokenPersistenceAdapter implements RefreshTokenRepository {

    private final SpringDataRefreshTokenRepository jpaRepository;

    RefreshTokenPersistenceAdapter(SpringDataRefreshTokenRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public RefreshTokenRecord save(RefreshTokenRecord token) {
        RefreshTokenJpaEntity entity = toEntity(token);
        RefreshTokenJpaEntity saved = jpaRepository.save(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<RefreshTokenRecord> findByTokenHash(String tokenHash) {
        return jpaRepository.findByTokenHashAndDeletedAtIsNull(tokenHash).map(this::toDomain);
    }

    @Override
    public void revokeAllActiveByUserId(UUID userId, Instant now) {
        jpaRepository.revokeAllActiveByUserId(userId, now);
    }

    private RefreshTokenJpaEntity toEntity(RefreshTokenRecord domain) {
        RefreshTokenJpaEntity entity = new RefreshTokenJpaEntity();
        entity.setId(domain.id());
        entity.setUserId(domain.userId());
        entity.setTokenHash(domain.tokenHash());
        entity.setExpiresAt(domain.expiresAt());
        entity.setRevoked(domain.revoked());
        entity.setCreatedAt(domain.createdAt());
        entity.setUpdatedAt(domain.updatedAt());
        entity.setDeletedAt(domain.deletedAt());
        return entity;
    }

    private RefreshTokenRecord toDomain(RefreshTokenJpaEntity entity) {
        return new RefreshTokenRecord(
                entity.getId(),
                entity.getUserId(),
                entity.getTokenHash(),
                entity.getExpiresAt(),
                entity.isRevoked(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt()
        );
    }
}
