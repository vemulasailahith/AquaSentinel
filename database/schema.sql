CREATE DATABASE IF NOT EXISTS aquasentinelDB;

USE aquasentinelDB;

-- 1. Users
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
);

-- 2. Pending email verification
CREATE TABLE email_verifications (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    otp VARCHAR(20) NOT NULL,
    expiry_time DATETIME NOT NULL,
    name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);

-- 3. Water issues reported by users
CREATE TABLE water_issues (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    reporter_id BIGINT NOT NULL,
    category VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    latitude DECIMAL(9, 6),
    longitude DECIMAL(9, 6),
    address VARCHAR(255),
    priority VARCHAR(20),
    status VARCHAR(30) DEFAULT 'OPEN',
    observed_at DATETIME,
    FOREIGN KEY (reporter_id) REFERENCES users (id)
);

-- 4. Photos and videos attached to issues
CREATE TABLE issue_media (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    file_url VARCHAR(1024) NOT NULL,
    media_type VARCHAR(80),
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE CASCADE
);

-- 5. Technician work assignments
CREATE TABLE work_orders (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    issue_id BIGINT NOT NULL UNIQUE,
    technician_id BIGINT NOT NULL,
    assigned_by BIGINT NOT NULL,
    due_at DATETIME,
    status VARCHAR(30) DEFAULT 'ASSIGNED',
    FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES users (id),
    FOREIGN KEY (assigned_by) REFERENCES users (id)
);

-- 6. Issue status history
CREATE TABLE issue_events (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    actor_id BIGINT,
    old_status VARCHAR(30),
    new_status VARCHAR(30),
    note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE CASCADE,
    FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
);

-- 7. Work completion details
CREATE TABLE resolutions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    work_order_id BIGINT NOT NULL UNIQUE,
    repair_notes TEXT NOT NULL,
    resolved_at DATETIME NOT NULL,
    evidence_url VARCHAR(1024),
    FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON DELETE CASCADE
);

-- 8. Reporter feedback
CREATE TABLE feedback (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    reporter_id BIGINT NOT NULL,
    rating TINYINT NOT NULL,
    comment TEXT,
    UNIQUE (issue_id, reporter_id),
    FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE CASCADE,
    FOREIGN KEY (reporter_id) REFERENCES users (id)
);