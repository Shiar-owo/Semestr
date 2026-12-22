-- R1 MVP: Optional description on courses (CUR-01, CUR-02, SMTR-28)
ALTER TABLE courses
    ADD COLUMN description TEXT;
