#!/bin/bash
# =============================================================
# Campus WiFi Captive Portal — System Health Check
# Run anytime to verify system state in under 10 seconds.
# Usage: bash verify-system.sh
# =============================================================

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
PASS="${GREEN}[PASS]${NC}"; FAIL="${RED}[FAIL]${NC}"; WARN="${YELLOW}[WARN]${NC}"

echo ""
echo "============================================================"
echo "  Campus WiFi Captive Portal — System Health Check"
echo "============================================================"
echo ""

# ── 1. Hotspot Interface ──────────────────────────────────────
HOTSPOT_IP=$(ip addr show wlp0s20f3 2>/dev/null | awk '/inet / {print $2}' | grep "10.42")
if [ -n "$HOTSPOT_IP" ]; then
    echo -e "${PASS} Hotspot active: wlp0s20f3 = ${HOTSPOT_IP}"
else
    echo -e "${FAIL} Hotspot is OFF — start hotspot first!"
fi

# ── 2. Internet / Upstream Interface ─────────────────────────
INTERNET_IF=$(ip route show default | awk '/default/ {print $5}' | head -n 1)
if [ -n "$INTERNET_IF" ]; then
    INET_IP=$(ip addr show ${INTERNET_IF} 2>/dev/null | awk '/inet / {print $2}' | head -1)
    DEFAULT_GW=$(ip route show default | awk '{print $3}' | head -1)
    echo -e "${PASS} Internet interface up: ${INTERNET_IF} = ${INET_IP}, gateway = ${DEFAULT_GW}"
else
    echo -e "${FAIL} No default internet connection found! Plug in USB tether!"
fi

# ── 3. IP Forwarding ─────────────────────────────────────────
FWD=$(cat /proc/sys/net/ipv4/ip_forward 2>/dev/null)
if [ "$FWD" = "1" ]; then
    echo -e "${PASS} IP forwarding is ENABLED"
else
    echo -e "${FAIL} IP forwarding is DISABLED — run: sudo sysctl -w net.ipv4.ip_forward=1"
fi

# ── 4. IPSet ─────────────────────────────────────────────────
IPSET_OUT=$(sudo ipset list auth_users 2>&1)
if echo "$IPSET_OUT" | grep -q "Name: auth_users"; then
    COUNT=$(echo "$IPSET_OUT" | grep "Number of entries:" | awk '{print $4}')
    echo -e "${PASS} ipset auth_users exists (${COUNT} members)"
    if [ "$COUNT" -gt "0" ]; then
        echo "       Members: $(echo "$IPSET_OUT" | grep -A100 'Members:' | tail -n +2)"
    fi
else
    echo -e "${FAIL} ipset auth_users does NOT exist — run: sudo bash setup-firewall.sh"
fi

# ── 5. iptables FORWARD chain ────────────────────────────────
FWD_RULES=$(sudo iptables -L FORWARD -n 2>&1 | grep -c "ACCEPT\|DROP")
DROP_RULE=$(sudo iptables -L FORWARD -n 2>&1 | grep -c "DROP")
IPSET_RULE=$(sudo iptables -L FORWARD -n 2>&1 | grep -c "auth_users")
if [ "$IPSET_RULE" -gt "0" ]; then
    echo -e "${PASS} iptables FORWARD chain has ipset auth_users rule"
else
    echo -e "${FAIL} iptables FORWARD chain missing! Run: sudo bash setup-firewall.sh"
fi

# ── 6. iptables NAT MASQUERADE ───────────────────────────────
MASQ=$(sudo iptables -t nat -L POSTROUTING -n 2>&1 | grep "MASQUERADE")
if [ -n "$MASQ" ]; then
    echo -e "${PASS} MASQUERADE rule exists: ${MASQ}"
else
    echo -e "${FAIL} MASQUERADE rule MISSING — internet cannot route out!"
fi

# ── 7. iptables PREROUTING (captive portal redirect) ─────────
PREROUTE=$(sudo iptables -t nat -L PREROUTING -n 2>&1 | grep "DNAT")
if [ -n "$PREROUTE" ]; then
    echo -e "${PASS} PREROUTING captive portal redirect exists"
else
    echo -e "${WARN} PREROUTING DNAT rule not found (captive portal redirect missing)"
fi

# ── 8. Backend (Node.js) ─────────────────────────────────────
BACKEND=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 http://localhost:5000/health)
if [ "$BACKEND" = "200" ]; then
    echo -e "${PASS} Backend API is running (http://localhost:5000)"
else
    echo -e "${FAIL} Backend API is DOWN — start with: cd backend && npm run dev"
fi

# ── 9. Frontend (Vite) ───────────────────────────────────────
FRONTEND=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 http://10.42.0.1:5173)
if [ "$FRONTEND" = "200" ]; then
    echo -e "${PASS} Frontend is running (http://10.42.0.1:5173)"
else
    echo -e "${WARN} Frontend not reachable at 10.42.0.1:5173 (start with: cd frontend && npm run dev)"
fi

# ── 10. Redis ────────────────────────────────────────────────
REDIS=$(redis-cli -e PING 2>/dev/null)
if [ "$REDIS" = "PONG" ]; then
    SESSIONS=$(redis-cli -e KEYS "session:*" 2>/dev/null | wc -l)
    echo -e "${PASS} Redis is running (${SESSIONS} active sessions)"
else
    echo -e "${FAIL} Redis is DOWN — start with: sudo systemctl start redis"
fi

# ── 11. MySQL ────────────────────────────────────────────────
MYSQL_CHECK=$(mysql -u root -p'123456789' campus_wifi -e "SELECT COUNT(*) FROM users;" 2>/dev/null | tail -1)
if [ -n "$MYSQL_CHECK" ]; then
    DEVICES=$(mysql -u root -p'123456789' campus_wifi -e "SELECT COUNT(*) FROM devices;" 2>/dev/null | tail -1)
    echo -e "${PASS} MySQL running (${MYSQL_CHECK} users, ${DEVICES} devices)"
else
    echo -e "${FAIL} MySQL is DOWN or connection failed"
fi

# ── 12. Connectivity test (ping internet) ───────────────────
PING_OUT=$(ping -c 1 -W 2 8.8.8.8 2>&1 | grep -c "1 received")
if [ "$PING_OUT" -gt "0" ]; then
    LATENCY=$(ping -c 1 -W 2 8.8.8.8 2>&1 | grep "time=" | awk -F'time=' '{print $2}')
    echo -e "${PASS} Internet reachable (${LATENCY})"
else
    echo -e "${FAIL} Cannot ping 8.8.8.8 — no internet on this machine!"
fi

echo ""
echo "============================================================"
echo " Quick Login Latency Check (login API):"
TIME=$(curl -s -o /dev/null -w "%{time_total}s" --max-time 5 \
    -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@campus.edu","password":"Test@1234"}')
echo "  POST /api/auth/login → ${TIME}"
echo "============================================================"
echo ""
