#!/bin/bash
# =============================================================
# wifi-disconnect-watcher.sh
# Monitors connected devices and revokes ipset access when
# a device disconnects from the hotspot.
# Run as: sudo bash wifi-disconnect-watcher.sh
# =============================================================

POLL_INTERVAL=15

echo "[*] WiFi Disconnect Watcher started — polling every ${POLL_INTERVAL}s"

while true; do
    # Get IPs currently authenticated in ipset
    AUTHED_IPS=$(ipset list auth_users 2>/dev/null | awk '/^[0-9]/{print $1}')

    if [ -z "$AUTHED_IPS" ]; then
        sleep "$POLL_INTERVAL"
        continue
    fi

    for auth_ip in $AUTHED_IPS; do
        # Check if this IP still has an ARP entry (device is still connected)
        ARP_ENTRY=$(arp -n 2>/dev/null | awk -v ip="$auth_ip" '$1==ip && $3 != "(incomplete)" {print $1}')

        # Also check DHCP clients list
        DHCP_ENTRY=$(ip neigh show dev wlp0s20f3 2>/dev/null | awk -v ip="$auth_ip" '$1==ip && $5!="FAILED" {print $1}')

        if [ -z "$ARP_ENTRY" ] && [ -z "$DHCP_ENTRY" ]; then
            echo "[!] Device ${auth_ip} no longer reachable — revoking access..."
            ipset del auth_users "$auth_ip" 2>/dev/null && \
                echo "[+] Removed ${auth_ip} from ipset auth_users"

            # Clear matching Redis sessions
            redis-cli KEYS "session:*" 2>/dev/null | while read -r key; do
                VAL=$(redis-cli GET "$key" 2>/dev/null)
                if echo "$VAL" | grep -q "\"ip\":\"${auth_ip}\"" 2>/dev/null; then
                    redis-cli DEL "$key" >/dev/null
                    echo "[+] Cleared Redis session: ${key}"
                fi
            done
        fi
    done

    sleep "$POLL_INTERVAL"
done
