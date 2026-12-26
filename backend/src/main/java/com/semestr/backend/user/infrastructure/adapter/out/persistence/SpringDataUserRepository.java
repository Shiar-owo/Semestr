package com.semestr.backend.user.infrastructure.adapter.out.persistence;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpringDataUserRepository extends JpaRepository<UserJpaEntity, UUID> {

    @Query("select count(u) > 0 from UserJpaEntity u where lower(u.email) = lower(:email) and u.deletedAt is null")
    boolean existsActiveByEmail(@Param("email") String email);

    @Query("select u from UserJpaEntity u where lower(u.email) = lower(:email) and u.deletedAt is null")
    Optional<UserJpaEntity> findActiveByEmail(@Param("email") String email);

    Optional<UserJpaEntity> findByIdAndDeletedAtIsNull(UUID id);

    Optional<UserJpaEntity> findByCalendarTokenHashAndDeletedAtIsNull(String calendarTokenHash);
}
