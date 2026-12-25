-- User date display format preference (SMTR-174)
ALTER TABLE users
    ADD COLUMN date_format VARCHAR(20) NOT NULL DEFAULT 'WEEKDAY_LONG',
    ADD CONSTRAINT chk_users_date_format CHECK (
        date_format IN ('WEEKDAY_LONG', 'WEEKDAY_SHORT', 'MEDIUM', 'SHORT', 'ISO')
    );
