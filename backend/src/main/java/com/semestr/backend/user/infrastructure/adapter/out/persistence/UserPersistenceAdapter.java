package com.semestr.backend.user.infrastructure.adapter.out.persistence;

import com.semestr.backend.shared.domain.ConflictException;
import com.semestr.backend.user.domain.model.UserAccount;
import com.semestr.backend.user.domain.port.out.UserAccountRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Repository;

@Repository
class UserPersistenceAdapter implements UserAccountRepository {

    private final SpringDataUserRepository jpaRepository;

    UserPersistenceAdapter(SpringDataUserRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public boolean existsActiveByEmail(String normalizedEmail) {
        return jpaRepository.existsActiveByEmail(normalizedEmail);
    }

    @Override
    public Optional<UserAccount> findActiveByEmail(String normalizedEmail) {
        return jpaRepository.findActiveByEmail(normalizedEmail).map(this::toDomain);
    }

    @Override
    public Optional<UserAccount> findActiveById(UUID id) {
        return jpaRepository.findByIdAndDeletedAtIsNull(id).map(this::toDomain);
    }

    @Override
    public UserAccount save(UserAccount userAccount) {
        UserJpaEntity entity = toEntity(userAccount);
        try {
            UserJpaEntity saved = jpaRepository.saveAndFlush(entity);
            return toDomain(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Ya existe una cuenta registrada con este correo");
        }
    }

    private UserJpaEntity toEntity(UserAccount domain) {
        UserJpaEntity entity = new UserJpaEntity();
        entity.setId(domain.id());
        entity.setName(domain.name());
        entity.setEmail(domain.email());
        entity.setPasswordHash(domain.passwordHash());
        entity.setTimezone(domain.timezone());
        entity.setEducationLevel(domain.educationLevel());
        entity.setDefaultReminderMinutes(domain.defaultReminderMinutes());
        entity.setCreatedAt(domain.createdAt());
        entity.setUpdatedAt(domain.updatedAt());
        entity.setDeletedAt(domain.deletedAt());
        return entity;
    }

    private UserAccount toDomain(UserJpaEntity entity) {
        return new UserAccount(
                entity.getId(),
                entity.getName(),
                entity.getEmail(),
                entity.getPasswordHash(),
                entity.getTimezone(),
                entity.getEducationLevel(),
                entity.getDefaultReminderMinutes(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt()
        );
    }
}
