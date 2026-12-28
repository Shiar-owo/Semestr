-- SMTR-37 / SMTR-108 (VIS-08, VIS-09, CA-09):
-- Partial index supporting weekly completed activities count on (user_id, completed_at).
CREATE INDEX idx_activities_user_completed_at_active
    ON activities (user_id, completed_at)
    WHERE deleted_at IS NULL AND status = 'COMPLETADA';
