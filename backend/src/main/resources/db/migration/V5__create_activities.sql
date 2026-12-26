-- R1 MVP: Activities (ACT-01..04, RN-01, RN-02, RN-08, RNF-04, RNF-15, RNF-19)
CREATE TABLE activities (
    id                    UUID         PRIMARY KEY,
    user_id               UUID         NOT NULL REFERENCES users (id),
    course_id             UUID         REFERENCES courses (id),
    title                 VARCHAR(200) NOT NULL,
    description           TEXT,
    type                  VARCHAR(20)  NOT NULL DEFAULT 'TAREA',
    due_date              TIMESTAMPTZ  NOT NULL,
    end_date              TIMESTAMPTZ,
    all_day               BOOLEAN      NOT NULL DEFAULT FALSE,
    priority              VARCHAR(10)  NOT NULL DEFAULT 'MEDIA',
    status                VARCHAR(15)  NOT NULL DEFAULT 'PENDIENTE',
    completed_at          TIMESTAMPTZ,
    remind_before_minutes INT,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at            TIMESTAMPTZ,
    CONSTRAINT chk_activities_type CHECK (type IN ('TAREA', 'EXAMEN', 'PROYECTO', 'EXPOSICION', 'OTRO')),
    CONSTRAINT chk_activities_priority CHECK (priority IN ('BAJA', 'MEDIA', 'ALTA')),
    CONSTRAINT chk_activities_status CHECK (status IN ('PENDIENTE', 'COMPLETADA')),
    CONSTRAINT chk_activities_end_date_gte_due_date CHECK (end_date IS NULL OR end_date >= due_date),
    CONSTRAINT chk_activities_remind_before_non_negative CHECK (remind_before_minutes IS NULL OR remind_before_minutes >= 0)
);

CREATE INDEX idx_activities_user_due_date_active
    ON activities (user_id, due_date)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_activities_user_status_active
    ON activities (user_id, status)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_activities_user_course_active
    ON activities (user_id, course_id)
    WHERE deleted_at IS NULL;
