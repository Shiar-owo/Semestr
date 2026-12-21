-- R1 MVP: Users & Refresh Tokens (AUT-01, AUT-02, AUT-03, AUT-05, PRV-01, RNF-19)
CREATE TABLE users (
    id                       UUID         PRIMARY KEY,
    name                     VARCHAR(100) NOT NULL,
    email                    VARCHAR(150) NOT NULL,
    password_hash            VARCHAR(255) NOT NULL,
    timezone                 VARCHAR(50)  NOT NULL DEFAULT 'America/Lima',
    education_level          VARCHAR(15),
    default_reminder_minutes INT,
    calendar_token_hash      VARCHAR(64),
    deletion_requested_at    TIMESTAMPTZ,
    deletion_scheduled_at    TIMESTAMPTZ,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at               TIMESTAMPTZ,
    CONSTRAINT chk_users_education_level CHECK (
        education_level IS NULL OR education_level IN ('UNIVERSIDAD', 'INSTITUTO', 'MAESTRIA', 'DOCTORADO', 'OTRO')
    ),
    CONSTRAINT chk_users_default_reminder_minutes CHECK (
        default_reminder_minutes IS NULL OR default_reminder_minutes >= 0
    )
);

CREATE UNIQUE INDEX uq_users_email_active
    ON users (LOWER(email))
    WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX uq_users_calendar_token_hash_active
    ON users (calendar_token_hash)
    WHERE calendar_token_hash IS NOT NULL AND deleted_at IS NULL;

CREATE TABLE refresh_tokens (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES users (id),
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ  NOT NULL,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_refresh_tokens_token_hash
    ON refresh_tokens (token_hash)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_refresh_tokens_user_id_active
    ON refresh_tokens (user_id)
    WHERE deleted_at IS NULL AND revoked = FALSE;
