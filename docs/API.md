# REST API Documentation

**Base URL (dev):** `http://localhost:5000/api`  
All protected endpoints require `Authorization: Bearer <accessToken>` header.

---

## Authentication

### POST `/auth/register`
Register a new student or faculty account.

**Body:**
```json
{
  "name": "Alice Student",
  "email": "alice@campus.edu",
  "password": "Test@1234",
  "role": "student",
  "studentId": "STU2024001",
  "department": "Computer Science"
}
```
**Response 201:**
```json
{ "success": true, "message": "Registration successful. Please log in." }
```
**Errors:** 400 missing fields · 409 email taken

---

### POST `/auth/login`
Login and receive access + refresh tokens.

**Body:**
```json
{
  "email": "alice@campus.edu",
  "password": "Test@1234",
  "macAddress": "AA:BB:CC:DD:EE:FF"
}
```
> `macAddress` is optional in dev mode; the server falls back to header `X-Client-MAC`.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "<jwt>",
    "refreshToken": "<jwt>",
    "user": { "id": 1, "name": "Alice", "email": "...", "role": "student", "maxDevices": 1 }
  }
}
```
**Errors:** 400 missing fields · 401 wrong credentials · 403 device limit reached

---

### POST `/auth/logout` 🔒
Revoke current access token and delete Redis session.

**Response 200:**
```json
{ "success": true, "message": "Logged out successfully" }
```

---

### POST `/auth/refresh`
Exchange a refresh token for a new access token.

**Body:**
```json
{ "refreshToken": "<jwt>", "macAddress": "AA:BB:CC:DD:EE:FF" }
```
**Response 200:**
```json
{ "success": true, "data": { "accessToken": "<new-jwt>" } }
```

---

### GET `/auth/me` 🔒
Get the currently authenticated user's profile.

**Response 200:**
```json
{ "success": true, "data": { "id": 1, "name": "...", "email": "...", "role": "student" } }
```

---

## Profile

### GET `/profile` 🔒
Fetch own profile.

### PUT `/profile` 🔒
Update name, department, studentId.

**Body:**
```json
{ "name": "Alice Student", "department": "CS", "studentId": "STU2024001" }
```

### PUT `/profile/password` 🔒
Change password.

**Body:**
```json
{ "currentPassword": "Test@1234", "newPassword": "NewPass@5678" }
```

### GET `/profile/logs` 🔒
Get own event log. Query: `?page=1&limit=20`

---

## Devices

### GET `/devices` 🔒
List all registered devices for the current user.

**Response 200:**
```json
{ "success": true, "data": [ { "id": 1, "mac_address": "AA:BB:CC:DD:EE:FF", "device_name": "My Laptop", "is_active": 1 } ] }
```

### POST `/devices` 🔒
Register a new device. Enforces per-role device limit.

**Body:**
```json
{ "macAddress": "BB:CC:DD:EE:FF:00", "deviceName": "My Phone" }
```
**Errors:** 403 device limit reached · 409 MAC already registered

### DELETE `/devices/:id` 🔒
Remove a device and invalidate its Redis session.

---

## Admin (🔒 `admin` or `faculty`)

### GET `/admin/users` 🔒 (admin only)
List all users. Query: `?page=1&limit=20&role=student`

### PATCH `/admin/users/:id/status` 🔒 (admin only)
Activate or deactivate a user.

**Body:** `{ "isActive": false }`

### DELETE `/admin/sessions/:userId` 🔒 (admin only)
Force-invalidate all Redis sessions for a user.

### GET `/admin/logs` 🔒
Get all audit logs. Query: `?page=1&limit=50&action=LOGIN`

### GET `/admin/devices` 🔒
Get all registered devices across all users.

---

## Redis Key Schema

| Key Pattern                      | TTL   | Value               |
|----------------------------------|-------|---------------------|
| `session:{userId}:{macNoColons}` | 8h    | JSON session object |
| `blacklist:{jti}`                | 8h    | "1"                 |
| `device:{macNoColons}`           | 1h    | userId string       |
| `ratelimit:{ip}:{path}`          | 1min  | request count int   |

---

## HTTP Status Codes

| Code | Meaning                           |
|------|-----------------------------------|
| 200  | OK                                |
| 201  | Created                           |
| 400  | Bad Request (validation error)    |
| 401  | Unauthorized (missing/bad token)  |
| 403  | Forbidden (role/device limit)     |
| 404  | Not Found                         |
| 409  | Conflict (duplicate email/MAC)    |
| 429  | Too Many Requests (rate limited)  |
| 500  | Internal Server Error             |

---

## Custom Headers

| Header          | Description                                      |
|-----------------|--------------------------------------------------|
| `X-Client-MAC`  | Override MAC address detection in dev mode       |
| `Authorization` | `Bearer <accessToken>` for protected endpoints   |
