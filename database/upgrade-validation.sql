-- Review and run against an existing AquaSentinel database after selecting it.
-- No database is selected automatically and no records are deleted.
ALTER TABLE email_verifications
MODIFY otp VARCHAR(60) NOT NULL,
MODIFY expiry_time DATETIME(6) NOT NULL;

ALTER TABLE water_issues MODIFY observed_at DATETIME(6);

ALTER TABLE work_orders MODIFY due_at DATETIME(6);

ALTER TABLE issue_events
MODIFY created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);

ALTER TABLE issue_media
MODIFY uploaded_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
ADD COLUMN IF NOT EXISTS purpose VARCHAR(30) NOT NULL DEFAULT 'REPORT',
ADD COLUMN IF NOT EXISTS original_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS storage_path VARCHAR(512),
ADD COLUMN IF NOT EXISTS file_size BIGINT,
ADD COLUMN IF NOT EXISTS uploaded_by BIGINT;

ALTER TABLE resolutions
MODIFY resolved_at DATETIME(6) NOT NULL,
MODIFY evidence_url VARCHAR(1024);

-- Fresh schemas include uk_feedback_issue_reporter. Check for that index and
-- duplicate feedback before adding the unique constraint to an older database.