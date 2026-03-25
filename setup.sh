#!/bin/bash
# =============================================================
# Campus WiFi Portal – One-shot Setup Script
# Run from the project root: bash setup.sh
# =============================================================
set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()    { echo -e "${BLUE}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

info "Campus WiFi Portal – Setup"
echo ""

# ── 1. Check Node.js ─────────────────────────────────────────
if ! command -v node &>/dev/null; then
  warn "Node.js not found. Installing via NodeSource (v20 LTS)..."
  # Fedora/RHEL
  if command -v dnf &>/dev/null; then
    curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
    sudo dnf install -y nodejs
  # Debian/Ubuntu
  elif command -v apt-get &>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
    sudo apt-get install -y nodejs
  else
    error "Cannot auto-install Node.js. Please install Node.js 20 LTS manually: https://nodejs.org"
  fi
fi
success "Node.js $(node --version) found"

# ── 2. Check MySQL ────────────────────────────────────────────
if ! command -v mysql &>/dev/null; then
  warn "MySQL client not found. Please install MySQL 8.0."
else
  success "MySQL client found"
fi

# ── 3. Check Redis ────────────────────────────────────────────
if ! command -v redis-cli &>/dev/null; then
  warn "Redis not found. Please install Redis 7+."
else
  success "Redis found"
fi

# ── 4. Backend dependencies ───────────────────────────────────
info "Installing backend dependencies..."
cd backend
npm install
if [ ! -f ".env" ]; then
  cp .env.example .env
  warn "Created backend/.env from template. Please edit it with your credentials before starting."
fi
success "Backend ready"

# ── 5. Frontend dependencies ──────────────────────────────────
cd ../frontend
info "Installing frontend dependencies..."
npm install
success "Frontend ready"

cd ..

# ── 6. Database setup prompt ──────────────────────────────────
echo ""
echo "─────────────────────────────────────────────"
info "Database setup (requires MySQL root password):"
read -p "  Run schema.sql now? [y/N] " yn
if [[ "$yn" =~ ^[Yy]$ ]]; then
  read -sp "  MySQL root password: " DBPASS; echo ""
  mysql -u root -p"$DBPASS" < database/schema.sql
  success "Schema created"
  read -p "  Load sample seed data? [y/N] " yn2
  if [[ "$yn2" =~ ^[Yy]$ ]]; then
    mysql -u root -p"$DBPASS" campus_wifi < database/seeds.sql
    success "Seed data loaded (password: Test@1234)"
  fi
fi

echo ""
echo "─────────────────────────────────────────────"
success "Setup complete!"
echo ""
echo "  1. Edit  backend/.env  with your DB password and JWT secrets"
echo "  2. Start Redis:    redis-server config/redis.conf"
echo "  3. Start backend:  cd backend && npm run dev"
echo "  4. Start frontend: cd frontend && npm run dev"
echo "  5. Open:           http://localhost:5173"
echo ""
echo "  For captive portal (Linux hotspot):"
echo "    sudo bash config/iptables.sh"
echo "    sudo cp config/dnsmasq.conf /etc/dnsmasq.d/campuswifi.conf"
echo "    sudo systemctl restart dnsmasq"
echo ""
