-- SMTR-36 / SMTR-105 (VIS-02, CA-05, RNF-08):
-- Partial expression index supporting lower-bound calendar range queries
-- COALESCE(end_date, due_date) >= :from alongside idx_activities_user_due_date_active.
CREATE INDEX idx_activities_user_effective_end_active
    ON activities (user_id, COALESCE(end_date, due_date))
    WHERE deleted_at IS NULL;
