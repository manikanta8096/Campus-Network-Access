#!/bin/bash
# =============================================================
# start-kafka.sh — Start Kafka container + auto-start on reboot
# Run WITHOUT sudo: bash start-kafka.sh
# =============================================================

set -e

echo "[*] Checking Kafka container status..."

# Try to start existing container first
if podman start kafka 2>/dev/null; then
    echo "[+] Existing Kafka container started"
else
    echo "[!] Container not found — creating from docker.io..."
    # Must specify docker.io explicitly to avoid wrong registry
    podman run -d \
      --name kafka \
      --network host \
      -e KAFKA_NODE_ID=1 \
      -e KAFKA_PROCESS_ROLES=broker,controller \
      -e KAFKA_LISTENERS=PLAINTEXT://localhost:9092,CONTROLLER://localhost:9093 \
      -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
      -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER \
      -e KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT \
      -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093 \
      -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 \
      -e KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1 \
      -e KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1 \
      -e KAFKA_AUTO_CREATE_TOPICS_ENABLE=true \
      docker.io/apache/kafka:latest
    echo "[+] Kafka container created from docker.io/apache/kafka:latest"
fi

echo "[*] Waiting for Kafka to become ready..."
sleep 6

# Verify it's listening
if nc -z localhost 9092 2>/dev/null; then
    echo "[+] Kafka is UP on localhost:9092 ✅"
else
    echo "[!] Kafka may still be initializing — check with: podman logs kafka"
fi

# ── Install systemd USER service (no sudo needed) ─────────────
SERVICE_DIR="$HOME/.config/systemd/user"
mkdir -p "$SERVICE_DIR"

cat > "$SERVICE_DIR/kafka-podman.service" << 'EOF'
[Unit]
Description=Kafka Podman Container (auto-start)
After=default.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/podman start kafka
ExecStop=/usr/bin/podman stop -t 10 kafka

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable kafka-podman.service
echo "[+] Systemd user service installed — Kafka will auto-start on login"

# Enable lingering so it starts before any login session
loginctl enable-linger "$USER" 2>/dev/null && echo "[+] Linger enabled — Kafka starts at boot" || true

echo ""
echo "=============================================="
echo "[+] DONE! Kafka is running."
echo "  Verify:  podman ps | grep kafka"
echo "  Logs:    podman logs kafka"
echo "  Status:  systemctl --user status kafka-podman"
echo "=============================================="
