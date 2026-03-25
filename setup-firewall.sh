#!/bin/bash
# =============================================================
# Campus WiFi Captive Portal — Firewall Setup (FINAL)
#
# ARCHITECTURE (confirmed by `ip addr` + `ip route`):
#   wlp0s20f3   = WiFi adapter running the Hotspot AP
#                 IP: 10.42.0.1/24   (phones connect here)
#
#   usb0 (or similar) = USB LAN adapter / tethered phone providing internet
#                 IP: 10.79.42.x/24  (this is the upstream!)
#                 Default gateway: 10.79.42.42
#
# MASQUERADE must go out via the upstream interface (NOT wlp0s20f3)
# =============================================================
set -e

HOTSPOT_IF="wlp0s20f3"
# Auto-detect the default upstream internet interface
INTERNET_IF=$(ip route show default | awk '/default/ {print $5}' | head -n 1)

HOTSPOT_SUBNET="10.42.0.0/24"
PORTAL_IP="10.42.0.1"
PORTAL_PORT="5173"

# ── Guard: check hotspot is on ────────────────────────────────
HOTSPOT_CHECK=$(ip addr show ${HOTSPOT_IF} 2>/dev/null | grep "10.42.0.1" || true)
if [ -z "$HOTSPOT_CHECK" ]; then
    echo "[!] Hotspot is NOT active (no 10.42.0.1 on ${HOTSPOT_IF})"
    echo "[!] Turn on Hotspot first, then re-run: sudo bash setup-firewall.sh"
    exit 1
fi
echo "[+] Hotspot confirmed active on ${HOTSPOT_IF} (10.42.0.1)"

# ── Guard: check internet interface is up ─────────────────────
if [ -z "$INTERNET_IF" ]; then
    echo "[!] No default internet connection found! Your computer is entirely offline."
    echo "[!] Plug in USB LAN / phone tether, ensure you get internet, and try again."
    exit 1
fi

INET_CHECK=$(ip addr show ${INTERNET_IF} 2>/dev/null | grep "inet " || true)
if [ -z "$INET_CHECK" ]; then
    echo "[!] Internet interface ${INTERNET_IF} does not have an IP address."
    echo "[!] Plug in USB LAN / phone tether and try again."
    exit 1
fi
echo "[+] Internet interface ${INTERNET_IF} confirmed up"

# ── Step 1: Enable IP forwarding ─────────────────────────────
echo "[*] Enabling IP forwarding..."
echo 1 > /proc/sys/net/ipv4/ip_forward
sysctl -w net.ipv4.ip_forward=1 >/dev/null

# ── Step 2: Remove old firewalld rules ───────────────────────
echo "[*] Removing old firewalld port-forwards..."
firewall-cmd --zone=nm-shared --remove-forward-port=port=80:proto=tcp:toport=${PORTAL_PORT}:toaddr=${PORTAL_IP} 2>/dev/null || true

# ── Step 3: Create/flush ipset ──────────────────────────────
echo "[*] Setting up ipset..."
ipset create auth_users hash:ip timeout 0 2>/dev/null || true
ipset flush auth_users

# ── Step 4: Flush old iptables ──────────────────────────────
echo "[*] Flushing old iptables rules..."
iptables -F INPUT
iptables -F FORWARD
iptables -t nat -F PREROUTING
iptables -t nat -F POSTROUTING

# ── Step 4b: INPUT rules — allow phones to reach local services ─
echo "[*] Allowing phones to reach portal and backend..."
# Allow hotspot clients to reach Vite portal (5173)
iptables -A INPUT -i ${HOTSPOT_IF} -p tcp --dport 5173 -j ACCEPT
# Allow hotspot clients to reach Node.js backend (5000) — needed for login/register
iptables -A INPUT -i ${HOTSPOT_IF} -p tcp --dport 5000 -j ACCEPT
# Allow DNS from hotspot clients to local dnsmasq
iptables -A INPUT -i ${HOTSPOT_IF} -p udp --dport 53 -j ACCEPT
iptables -A INPUT -i ${HOTSPOT_IF} -p tcp --dport 53 -j ACCEPT
# Allow DHCP
iptables -A INPUT -i ${HOTSPOT_IF} -p udp --dport 67 -j ACCEPT
# Allow established return traffic
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT

# ── Step 5: FORWARD chain ────────────────────────────────────
echo "[*] Building FORWARD chain..."

# Always allow DNS (phones need DNS even before auth to reach the portal)
iptables -A FORWARD -i ${HOTSPOT_IF} -p udp --dport 53 -j ACCEPT
iptables -A FORWARD -i ${HOTSPOT_IF} -p tcp --dport 53 -j ACCEPT

# Allow existing connections (return traffic from internet back to phone)
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT

# Allow authenticated IPs (in ipset) to pass freely
iptables -A FORWARD -i ${HOTSPOT_IF} -m set --match-set auth_users src -j ACCEPT

# Drop all other traffic from hotspot (unauthenticated internet)
iptables -A FORWARD -i ${HOTSPOT_IF} -j DROP

# ── Step 6: PREROUTING (captive portal redirect) ─────────────
echo "[*] Setting up captive portal redirect..."
# Redirect unauthenticated HTTP to the portal
iptables -t nat -A PREROUTING -i ${HOTSPOT_IF} \
    -m set ! --match-set auth_users src \
    -p tcp --dport 80 \
    -j DNAT --to-destination ${PORTAL_IP}:${PORTAL_PORT}

# ── Step 7: POSTROUTING (NAT / MASQUERADE) ──────────────────
echo "[*] Setting up MASQUERADE on ${INTERNET_IF}..."
# Route hotspot traffic out through the USB internet interface
iptables -t nat -A POSTROUTING -s ${HOTSPOT_SUBNET} -o ${INTERNET_IF} -j MASQUERADE

# ── Step 8: Sudoers for ipset ────────────────────────────────
echo "[*] Configuring sudoers..."
echo "sasikiransrinivas ALL=(ALL) NOPASSWD: /usr/sbin/ipset" > /etc/sudoers.d/wifi-portal
chmod 0440 /etc/sudoers.d/wifi-portal

# ── Final Report ─────────────────────────────────────────────
echo ""
echo "========================================================"
echo "[+] FIREWALL CONFIGURED SUCCESSFULLY"
echo ""
echo "FORWARD chain:"
iptables -L FORWARD -n -v --line-numbers
echo ""
echo "NAT POSTROUTING:"
iptables -t nat -L POSTROUTING -n -v
echo ""
echo "NAT PREROUTING:"
iptables -t nat -L PREROUTING -n -v
echo ""
echo "IPSet (empty until first login):"
ipset list auth_users
echo "========================================================"
echo "[+] Now: start backend + frontend, connect phone, login"
echo "[+] After login: sudo ipset list auth_users"
echo "     → should show your phone's 10.42.0.x IP"
echo "========================================================"
