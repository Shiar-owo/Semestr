-- R1 MVP: Courses (CUR-01, CUR-02, CUR-03, RN-01, RNF-04, RNF-19)
CREATE TABLE courses (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES users (id),
    name       VARCHAR(120) NOT NULL,
    code       VARCHAR(30),
    professor  VARCHAR(120),
    period     VARCHAR(30),
    color      VARCHAR(7)   NOT NULL DEFAULT '#2563EB',
    archived   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_courses_color_hex CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE INDEX idx_courses_user_id_active
    ON courses (user_id)
    WHERE deleted_at IS NULL;
