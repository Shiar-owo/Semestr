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
    public Optional<UserAccount> findActiveByCalendarTokenHash(String calendarTokenHash) {
        return jpaRepository.findByCalendarTokenHashAndDeletedAtIsNull(calendarTokenHash)
                .map(this::toDomain);
    }

    @Override
    public UserAccount save(UserAccount userAccount) {
        UserJpaEntity entity = jpaRepository.findById(userAccount.id())
                .orElseGet(UserJpaEntity::new);
        copyDomainFields(userAccount, entity);
        try {
            UserJpaEntity saved = jpaRepository.saveAndFlush(entity);
            return toDomain(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Ya existe una cuenta registrada con este correo");
        }
    }

    private void copyDomainFields(UserAccount domain, UserJpaEntity entity) {
        entity.setId(domain.id());
        entity.setName(domain.name());
        entity.setEmail(domain.email());
        entity.setPasswordHash(domain.passwordHash());
        entity.setTimezone(domain.timezone());
        entity.setDateFormat(domain.dateFormat());
        entity.setEducationLevel(domain.educationLevel());
        entity.setDefaultReminderMinutes(domain.defaultReminderMinutes());
        entity.setCalendarTokenHash(domain.calendarTokenHash());
        entity.setCreatedAt(domain.createdAt());
        entity.setUpdatedAt(domain.updatedAt());
        entity.setDeletedAt(domain.deletedAt());
    }

    private UserAccount toDomain(UserJpaEntity entity) {
        return new UserAccount(
                entity.getId(),
                entity.getName(),
                entity.getEmail(),
                entity.getPasswordHash(),
                entity.getTimezone(),
                entity.getDateFormat(),
                entity.getEducationLevel(),
                entity.getDefaultReminderMinutes(),
                entity.getCalendarTokenHash(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt()
        );
    }
}
