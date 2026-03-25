#!/bin/bash
# =============================================================
# Captive Portal – IPTables NAT Configuration
# =============================================================
# This script sets up NAT rules that redirect all HTTP (port 80)
# traffic from connected clients to the captive portal backend.
# Run as root on the gateway/hotspot machine.
#
# CUSTOMIZE these variables to match your setup:
# IFACE       = wireless interface serving clients (e.g. wlan0)
# GATEWAY_IP  = IP of this machine on the hotspot subnet
# PORTAL_PORT = port where the frontend dev server / nginx runs
# =============================================================

IFACE="wlan0"
GATEWAY_IP="192.168.1.1"
PORTAL_PORT="5173"   # Vite dev server (use 80 / nginx in production)
BACKEND_PORT="5000"

echo "[*] Flushing existing NAT rules..."
iptables -t nat -F
iptables -F FORWARD

echo "[*] Enabling IP forwarding..."
echo 1 > /proc/sys/net/ipv4/ip_forward

# ── Allow established / related traffic ──────────────────────
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT

# ── Allow traffic to/from the portal itself ──────────────────
iptables -A FORWARD -i "$IFACE" -d "$GATEWAY_IP" -j ACCEPT

# ── Redirect HTTP → captive portal (pre-routing DNAT) ────────
iptables -t nat -A PREROUTING \
  -i "$IFACE" -p tcp --dport 80 \
  -j DNAT --to-destination "${GATEWAY_IP}:${PORTAL_PORT}"

# ── Redirect HTTPS → captive portal (optional – requires cert) ──
# iptables -t nat -A PREROUTING \
#   -i "$IFACE" -p tcp --dport 443 \
#   -j DNAT --to-destination "${GATEWAY_IP}:${PORTAL_PORT}"

# ── Masquerade outbound traffic (NAT for internet access) ────
iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE

# ── Allow DNS queries from clients ───────────────────────────
iptables -A INPUT  -i "$IFACE" -p udp --dport 53 -j ACCEPT
iptables -A INPUT  -i "$IFACE" -p tcp --dport 53 -j ACCEPT
iptables -A OUTPUT -p udp --sport 53 -j ACCEPT

# ── Allow portal ports from clients ──────────────────────────
iptables -A INPUT -i "$IFACE" -p tcp --dport "$PORTAL_PORT"  -j ACCEPT
iptables -A INPUT -i "$IFACE" -p tcp --dport "$BACKEND_PORT" -j ACCEPT

echo "[*] Done. Current NAT rules:"
iptables -t nat -L -n --line-numbers

# =============================================================
# To add an authenticated IP (grant internet after login):
# =============================================================
# add_authenticated_ip() {
#   IP=$1
#   iptables -I FORWARD -s "$IP" -j ACCEPT
#   iptables -t nat -I PREROUTING -s "$IP" -p tcp --dport 80 -j ACCEPT
# }
# add_authenticated_ip "192.168.1.102"

# =============================================================
# To remove an authenticated IP (on logout / session expire):
# =============================================================
# remove_authenticated_ip() {
#   IP=$1
#   iptables -D FORWARD -s "$IP" -j ACCEPT
#   iptables -t nat -D PREROUTING -s "$IP" -p tcp --dport 80 -j ACCEPT
# }

# =============================================================
# To persist rules across reboots (Debian/Ubuntu):
#   apt-get install iptables-persistent
#   netfilter-persistent save
# =============================================================
