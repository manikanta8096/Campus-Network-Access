# Troubleshooting Guide

---

## Backend Issues

### `ER_ACCESS_DENIED_ERROR: Access denied for user 'root'@'localhost'`
**Fix:** Check `DB_PASSWORD` in `backend/.env`. Make sure it matches your MySQL root password.
```bash
mysql -u root -p   # test credentials manually
```

### `ER_BAD_DB_ERROR: Unknown database 'campus_wifi'`
**Fix:** You haven't run the schema yet.
```bash
mysql -u root -p < database/schema.sql
```

### `Error: Redis connection refused ECONNREFUSED 127.0.0.1:6379`
**Fix:** Redis is not running.
```bash
redis-server config/redis.conf   # or
sudo systemctl start redis
redis-cli ping                   # should return PONG
```

### `JWT_ACCESS_SECRET is not set` / tokens are invalid across restarts
**Fix:** Set strong secrets in `.env`. Using the default dev values means tokens created by one run are invalid after a restart if you change the secret.

### CORS error in browser console
**Fix:** Confirm `CORS_ORIGIN` in `.env` exactly matches the frontend URL (including port, no trailing slash).
```
CORS_ORIGIN=http://localhost:5173
```

### Rate limit hit during development
**Fix:** Lower `AUTH_RATE_LIMIT_MAX` or temporarily increase the window.  
In Redis: `redis-cli del ratelimit:127.0.0.1:/api/auth/login` to clear.

---

## Frontend Issues

### Vite proxy not forwarding to backend
**Fix:** Make sure backend is running on port 5000 before starting Vite. The `vite.config.js` proxy target is `http://localhost:5000`.

### `401 Session expired or invalidated` immediately after login
**Fix:** Redis session was not written. Check Redis logs. If using a password, set `REDIS_PASSWORD` in `.env`.

### Page reloads redirect to `/login`
**Fix:** localStorage token was removed. Open DevTools → Application → Local Storage → check `wifi_token`.

### MAC address `FF:FF:FF:FF:FF:FF` in logs
**Fix (dev):** The frontend cannot read the client's real MAC. Either:
- Send `X-Client-MAC: AA:BB:CC:DD:EE:FF` header manually
- On the actual captive portal host, implement server-side ARP resolution:
  ```bash
  arp -n 192.168.1.102   # look up MAC from client IP
  ```

---

## Captive Portal (Network) Issues

### HTTP requests not redirected to portal
**Checklist:**
1. IPTables rules applied: `iptables -t nat -L -n`
2. IP forwarding enabled: `cat /proc/sys/net/ipv4/ip_forward` → should be `1`
3. Correct IFACE in `iptables.sh` (use `ip link` to check)

### DNS not resolving to gateway
**Checklist:**
1. DNSMasq running: `systemctl status dnsmasq`
2. Correct interface in `dnsmasq.conf`
3. Client received DNS from DHCP: `cat /etc/resolv.conf` on client

### Client can't reach portal after login
**Fix:** Add the client's IP to the IPTables FORWARD chain:
```bash
iptables -I FORWARD -s <client-ip> -j ACCEPT
```
Automate this in the backend's login endpoint using a shell exec call or a separate daemon listening on a UNIX socket.

### HTTPS requests bypass captive portal
**Cause:** Browsers with HSTS or DoH ignore redirects for HTTPS.
**Fix:** Add HTTPS redirection rule in `iptables.sh` (uncomment the HTTPS DNAT block) and set up a self-signed TLS certificate for the portal.

---

## Database Issues

### Seeds fail with `Duplicate entry` for `users.email`
**Fix:** Seeds are already loaded. Either truncate and re-run, or skip.
```sql
USE campus_wifi;
TRUNCATE TABLE logs;
TRUNCATE TABLE devices;
DELETE FROM users;
-- Then re-run seeds.sql
```

### `fk_device_user` constraint fails on device insert
**Fix:** The `user_id` in the insert does not match any row in `users`. Make sure seeds.sql was run before any device-related operations.

---

## General Tips

- **Logs:** Backend logs to `backend/logs/combined.log` — check there first.
- **JWT decode:** Use [jwt.io](https://jwt.io) to inspect token payload without verifying signature.
- **Redis inspect:** `redis-cli keys '*'` — lists all active keys. `redis-cli ttl session:1:AABBCCDDEEFF` — check session TTL.
- **Reset everything:**
  ```bash
  redis-cli flushall         # Clear all Redis data
  mysql -u root -p -e "DROP DATABASE campus_wifi;"
  mysql -u root -p < database/schema.sql
  mysql -u root -p campus_wifi < database/seeds.sql
  ```
