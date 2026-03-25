# Campus WiFi Authentication & Captive Portal System

A full-stack captive portal system for campus WiFi access management, featuring JWT + Redis session authentication, role-based access control (Student/Faculty/Admin), MAC address-based device management, and a beautiful React.js frontend.

---

## Technology Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18 + Vite 5 + React Router 6 |
| Backend    | Node.js + Express.js              |
| Database   | MySQL 8.0                        |
| Cache/Session | Redis 7                       |
| Auth       | JWT (access + refresh tokens)     |
| Hashing    | bcryptjs (rounds=12)              |
| Logging    | Winston                           |
| Network    | IPTables + DNSMasq                |

---

## Prerequisites

- **Node.js** ≥ 18.x
- **MySQL** ≥ 8.0
- **Redis** ≥ 7.x
- **npm** ≥ 9.x
- Linux (for captive portal config — optional for dev)

---

## Quick Start

### 1. Clone / Navigate

```bash
cd /path/to/MiniProjAnti
```

### 2. Database Setup

```bash
# Create DB and tables
mysql -u root -p < database/schema.sql

# Load sample users (password: Test@1234)
mysql -u root -p campus_wifi < database/seeds.sql
```

### 3. Redis Setup

```bash
# Option A – use custom config
redis-server config/redis.conf

# Option B – use system default
sudo systemctl start redis
```

### 4. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MySQL password, JWT secrets, etc.
npm run dev
```

Backend runs at: **http://localhost:5000**

### 5. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable              | Description                          | Required |
|-----------------------|--------------------------------------|----------|
| `DB_PASSWORD`         | MySQL root password                  | ✅       |
| `JWT_ACCESS_SECRET`   | Random 64+ char string               | ✅       |
| `JWT_REFRESH_SECRET`  | Random 64+ char string               | ✅       |
| `REDIS_PASSWORD`      | Redis requirepass value              | Optional |
| `CORS_ORIGIN`         | Frontend URL                         | ✅       |

---

## Sample Test Users

| Name                 | Email              | Password   | Role    | Max Devices |
|----------------------|--------------------|------------|---------|-------------|
| Alice Student        | alice@campus.edu   | Test@1234  | student | 1           |
| Bob Student          | bob@campus.edu     | Test@1234  | student | 1           |
| Prof. Carol Faculty  | carol@campus.edu   | Test@1234  | faculty | 5           |
| Prof. Dave Faculty   | dave@campus.edu    | Test@1234  | faculty | 5           |
| Admin User           | admin@campus.edu   | Test@1234  | admin   | 10          |

---

## Project Structure

```
MiniProjAnti/
├── backend/
│   ├── src/
│   │   ├── config/          # db.js, redis.js
│   │   ├── controllers/     # auth, profile, device, admin
│   │   ├── middleware/      # auth, rbac, rateLimiter, errorHandler
│   │   ├── models/          # user, device, log
│   │   ├── routes/          # auth, profile, device, admin
│   │   └── utils/           # jwt.js, logger.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios service
│   │   ├── components/      # Navbar, ProtectedRoute
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # All page components
│   │   └── styles/          # global.css
│   ├── index.html
│   └── vite.config.js
├── database/
│   ├── schema.sql
│   └── seeds.sql
├── config/
│   ├── iptables.sh
│   ├── dnsmasq.conf
│   └── redis.conf
└── docs/
    ├── README.md
    ├── API.md
    └── TROUBLESHOOTING.md
```

---

## Captive Portal Setup (Linux Gateway)

### Step 1: Configure DNSMasq

```bash
sudo cp config/dnsmasq.conf /etc/dnsmasq.d/campuswifi.conf
# Edit IFACE and gateway IP
sudo systemctl restart dnsmasq
```

### Step 2: Apply IPTables rules

```bash
sudo chmod +x config/iptables.sh
sudo ./config/iptables.sh
```

### Step 3: Enable IP forwarding permanently

```bash
echo "net.ipv4.ip_forward=1" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

### Step 4: Start the portal

```bash
# Terminal 1 – backend
cd backend && npm run dev

# Terminal 2 – frontend (or serve dist/ with nginx on port 80)
cd frontend && npm run dev
```

When a device connects to the hotspot and opens any URL:
1. DNS resolves to gateway IP (DNSMasq)
2. IPTables DNAT redirects port 80 → portal port
3. User sees the Captive Portal page → Login → Access granted

---

## Role Permissions

| Feature                   | Student | Faculty | Admin |
|---------------------------|:-------:|:-------:|:-----:|
| Register / Login          | ✅      | ✅      | ✅    |
| Manage own devices        | ✅      | ✅      | ✅    |
| Device limit              | 1       | 5       | 10    |
| View own logs             | ✅      | ✅      | ✅    |
| View all logs & devices   | ❌      | ✅      | ✅    |
| Manage users              | ❌      | ❌      | ✅    |
| Invalidate any session    | ❌      | ❌      | ✅    |

---

## Security Features

- **bcrypt** password hashing (rounds=12)
- **JWT** access tokens (8h) + refresh tokens (7d)
- **Redis blacklist** for revoked tokens on logout
- **Redis session** per (userId, MAC) pair
- **Redis rate limiting** (100 req/min global, 10 req/min auth endpoints)
- **Helmet** security headers
- **CORS** restricted to configured origin
- **Student single-device enforcement** — new device login invalidates previous session
- **Faculty device limit** — configurable per user
