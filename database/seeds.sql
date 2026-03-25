-- ============================================================
-- Campus WiFi Authentication System – Sample Data / Seeds
-- Run AFTER schema.sql
-- Passwords are all: Test@1234
-- ============================================================

USE campus_wifi;

-- ============================================================
-- Sample Users  (bcrypt rounds=12 hash of "Test@1234")
-- ============================================================
INSERT INTO users (name, email, password_hash, role, student_id, department, max_devices, is_active) VALUES
(
  'Alice Student',
  'alice@campus.edu',
  '$2a$12$YKMDn1UkqvVjm7lGMPRcLuvCxWr3bFLPdTlKbIq.1UyM4YP1kCiHK',
  'student',
  'STU2024001',
  'Computer Science',
  1,
  1
),
(
  'Bob Student',
  'bob@campus.edu',
  '$2a$12$YKMDn1UkqvVjm7lGMPRcLuvCxWr3bFLPdTlKbIq.1UyM4YP1kCiHK',
  'student',
  'STU2024002',
  'Electronics',
  1,
  1
),
(
  'Prof. Carol Faculty',
  'carol@campus.edu',
  '$2a$12$YKMDn1UkqvVjm7lGMPRcLuvCxWr3bFLPdTlKbIq.1UyM4YP1kCiHK',
  'faculty',
  'FAC2024001',
  'Computer Science',
  5,
  1
),
(
  'Prof. Dave Faculty',
  'dave@campus.edu',
  '$2a$12$YKMDn1UkqvVjm7lGMPRcLuvCxWr3bFLPdTlKbIq.1UyM4YP1kCiHK',
  'faculty',
  'FAC2024002',
  'Electrical Engineering',
  5,
  1
),
(
  'Admin User',
  'admin@campus.edu',
  '$2a$12$YKMDn1UkqvVjm7lGMPRcLuvCxWr3bFLPdTlKbIq.1UyM4YP1kCiHK',
  'admin',
  'ADMIN001',
  'IT Department',
  10,
  1
);

-- ============================================================
-- Sample Devices
-- ============================================================
INSERT INTO devices (user_id, mac_address, device_name, ip_address, is_active) VALUES
(1, 'AA:BB:CC:DD:EE:01', 'Alice Laptop',   '192.168.10.101', 1),
(3, 'AA:BB:CC:DD:EE:03', 'Carol Laptop',   '192.168.10.103', 1),
(3, 'AA:BB:CC:DD:EE:04', 'Carol Phone',    '192.168.10.104', 1),
(4, 'AA:BB:CC:DD:EE:05', 'Dave Desktop',   '192.168.10.105', 1);

-- ============================================================
-- Sample Logs
-- ============================================================
INSERT INTO logs (user_id, device_id, action, ip_address, mac_address, details) VALUES
(1, 1, 'LOGIN',          '192.168.10.101', 'AA:BB:CC:DD:EE:01', '{"browser":"Chrome"}'),
(3, 2, 'LOGIN',          '192.168.10.103', 'AA:BB:CC:DD:EE:03', '{"browser":"Firefox"}'),
(3, 3, 'DEVICE_ADDED',   '192.168.10.104', 'AA:BB:CC:DD:EE:04', '{"device_name":"Carol Phone"}');
