-- ============================================================
-- Campus WiFi Authentication System – Database Schema
-- MySQL 8.0+
-- ============================================================

CREATE DATABASE IF NOT EXISTS campus_wifi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_wifi;

-- ============================================================
-- Users Table
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120)    NOT NULL,
  email         VARCHAR(255)    NOT NULL UNIQUE,
  password_hash VARCHAR(255)    NOT NULL,
  role          ENUM('student','faculty','admin') NOT NULL DEFAULT 'student',
  student_id    VARCHAR(50)     NULL COMMENT 'Student roll number / faculty ID',
  department    VARCHAR(100)    NULL,
  max_devices   TINYINT UNSIGNED NOT NULL DEFAULT 1
                  COMMENT '1 for students, configurable for faculty',
  is_active     TINYINT(1)      NOT NULL DEFAULT 1,
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP
                  ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX  idx_email (email),
  INDEX  idx_role  (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Devices Table
-- ============================================================
CREATE TABLE IF NOT EXISTS devices (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED    NOT NULL,
  mac_address   VARCHAR(17)     NOT NULL
                  COMMENT 'Format: AA:BB:CC:DD:EE:FF',
  device_name   VARCHAR(100)    NULL,
  ip_address    VARCHAR(45)     NULL,
  is_active     TINYINT(1)      NOT NULL DEFAULT 1,
  registered_at DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP
                  ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_mac (mac_address),
  INDEX  idx_user  (user_id),
  CONSTRAINT fk_device_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Logs Table
-- ============================================================
CREATE TABLE IF NOT EXISTS logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED    NULL,
  device_id   INT UNSIGNED    NULL,
  action      VARCHAR(50)     NOT NULL
                COMMENT 'e.g. LOGIN, LOGOUT, REGISTER, DEVICE_ADDED, DEVICE_REMOVED, SESSION_INVALIDATED',
  ip_address  VARCHAR(45)     NULL,
  mac_address VARCHAR(17)     NULL,
  details     JSON            NULL COMMENT 'Extra context as JSON',
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_user      (user_id),
  INDEX idx_action    (action),
  INDEX idx_created   (created_at),
  CONSTRAINT fk_log_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_log_device
    FOREIGN KEY (device_id) REFERENCES devices(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Sessions Table (optional DB mirror of Redis sessions)
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
  id          VARCHAR(36)     NOT NULL COMMENT 'UUID / JTI',
  user_id     INT UNSIGNED    NOT NULL,
  mac_address VARCHAR(17)     NOT NULL,
  ip_address  VARCHAR(45)     NULL,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME        NOT NULL,
  is_revoked  TINYINT(1)      NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX idx_user_mac (user_id, mac_address),
  CONSTRAINT fk_session_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Analytics Logs Table
-- ============================================================
CREATE TABLE IF NOT EXISTS analytics_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED    NOT NULL,
  domain      VARCHAR(255)    NOT NULL,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_user      (user_id),
  INDEX idx_domain    (domain),
  INDEX idx_created   (created_at),
  CONSTRAINT fk_analytics_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Password Reset Requests Table
-- ============================================================
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED    NOT NULL,
  status      ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_status  (status),
  CONSTRAINT fk_reset_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

