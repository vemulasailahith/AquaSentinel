-- AquaSentinel normalized MySQL schema
--
-- The tables are in third normal form:
--   * each table stores one business concept;
--   * repeating data is split into child tables;
--   * relationships are represented with foreign keys;
--   * derived dashboard values are calculated by queries instead of stored.
--
-- The application currently stores status, priority, category, and media type
-- as strings. Their allowed values should be validated by the service layer.

CREATE DATABASE IF NOT EXISTS aquasentinelDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE aquasentinelDB;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    `role` VARCHAR(20) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (
        `role` IN (
            'REPORTER',
            'COORDINATOR',
            'TECHNICIAN'
        )
    )
);

-- Stores pending registration data until the OTP is verified. It is kept
-- separate from users so an unverified registration is not an active account.
CREATE TABLE IF NOT EXISTS email_verifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    otp VARCHAR(60) NOT NULL,
    expiry_time DATETIME(6) NOT NULL,
    name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_email_verifications_email UNIQUE (email),
    INDEX ix_email_verifications_expiry (expiry_time)
);

CREATE TABLE IF NOT EXISTS water_issues (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    reporter_id BIGINT NOT NULL,
    category VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    latitude DECIMAL(9, 6),
    longitude DECIMAL(9, 6),
    address VARCHAR(255),
    priority VARCHAR(20),
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    observed_at DATETIME(6),
    duplicate_of_issue_id BIGINT,
    PRIMARY KEY (id),
    CONSTRAINT fk_water_issues_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_water_issues_duplicate FOREIGN KEY (duplicate_of_issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE SET NULL,
    -- MySQL disallows a CHECK on this FK with ON DELETE SET NULL.
    -- Self-links and cycles are rejected by the transactional triage service.
    CONSTRAINT ck_water_issues_latitude CHECK (
        latitude IS NULL
        OR latitude BETWEEN -90 AND 90
    ),
    CONSTRAINT ck_water_issues_longitude CHECK (
        longitude IS NULL
        OR longitude BETWEEN -180 AND 180
    ),
    INDEX ix_water_issues_reporter (reporter_id),
    INDEX ix_water_issues_status (status),
    INDEX ix_water_issues_priority (priority)
);

CREATE TABLE IF NOT EXISTS issue_media (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    file_url VARCHAR(1024) NOT NULL,
    media_type VARCHAR(80),
    purpose VARCHAR(30) NOT NULL DEFAULT 'REPORT',
    original_name VARCHAR(255),
    storage_path VARCHAR(512),
    file_size BIGINT,
    uploaded_by BIGINT,
    uploaded_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_issue_media_issue FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_issue_media_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX ix_issue_media_issue (issue_id)
);

CREATE TABLE IF NOT EXISTS work_orders (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    technician_id BIGINT NOT NULL,
    assigned_by BIGINT NOT NULL,
    due_at DATETIME(6),
    status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',
    PRIMARY KEY (id),
    CONSTRAINT uk_work_orders_issue UNIQUE (issue_id),
    CONSTRAINT fk_work_orders_issue FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_work_orders_technician FOREIGN KEY (technician_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_work_orders_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX ix_work_orders_technician (technician_id),
    INDEX ix_work_orders_assigned_by (assigned_by),
    INDEX ix_work_orders_status (status),
    INDEX ix_work_orders_due_at (due_at)
);

CREATE TABLE IF NOT EXISTS issue_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    actor_id BIGINT,
    old_status VARCHAR(30),
    new_status VARCHAR(30),
    note TEXT,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_issue_events_issue FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_issue_events_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX ix_issue_events_issue_created (issue_id, created_at),
    INDEX ix_issue_events_actor (actor_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recipient_id BIGINT NOT NULL,
    issue_id BIGINT,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(40) NOT NULL,
    read_at DATETIME(6),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_notifications_issue FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX ix_notifications_recipient_created (recipient_id, created_at),
    INDEX ix_notifications_issue (issue_id)
);

CREATE TABLE IF NOT EXISTS resolutions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    work_order_id BIGINT NOT NULL,
    repair_notes TEXT NOT NULL,
    resolved_at DATETIME(6) NOT NULL,
    evidence_url VARCHAR(1024),
    PRIMARY KEY (id),
    CONSTRAINT uk_resolutions_work_order UNIQUE (work_order_id),
    CONSTRAINT fk_resolutions_work_order FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS feedback (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    reporter_id BIGINT NOT NULL,
    rating TINYINT NOT NULL,
    comment TEXT,
    PRIMARY KEY (id),
    -- The application policy allows one feedback response per reporter/issue.
    -- Remove this constraint if repeated feedback entries are required.
    CONSTRAINT uk_feedback_issue_reporter UNIQUE (issue_id, reporter_id),
    CONSTRAINT fk_feedback_issue FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_feedback_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_feedback_rating CHECK (rating BETWEEN 1 AND 5),
    INDEX ix_feedback_issue (issue_id),
    INDEX ix_feedback_reporter (reporter_id)
);
