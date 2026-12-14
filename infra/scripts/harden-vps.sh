#!/usr/bin/env bash
# Hardening OS untuk VPS production Interdispo (Ubuntu 24.04).
# Dibuat dari audit 14 Des 2026. Jalankan sebagai root:  sudo bash harden-vps.sh
# Setiap langkah idempoten (aman dijalankan ulang). Tidak me-reboot otomatis.
set -euo pipefail

SSH_PORT=53749
[[ $EUID -eq 0 ]] || { echo "Jalankan dengan sudo."; exit 1; }
log() { printf '\n[harden] %s\n' "$*"; }

log "1/5 Cek SSH efektif (harus: port $SSH_PORT, permitrootlogin no, passwordauthentication no)"
# Output disimpan dulu: dengan pipefail, `sshd -T | grep -q` bisa gagal palsu karena SIGPIPE.
SSHD_CFG="$(sshd -T)"
grep -E '^(port|permitrootlogin|passwordauthentication|kbdinteractiveauthentication) ' <<< "$SSHD_CFG"
if ! grep -qx "port ${SSH_PORT}" <<< "$SSHD_CFG"; then
  echo "Port SSH bukan $SSH_PORT. Sesuaikan SSH_PORT di skrip ini sebelum lanjut (supaya firewall tidak mengunci SSH)."; exit 1
fi
# Rapikan baris lama di sshd_config utama supaya tidak membingungkan (drop-in sudah 'no').
if grep -qE '^\s*PermitRootLogin\s+yes' /etc/ssh/sshd_config; then
  cp -a /etc/ssh/sshd_config /etc/ssh/sshd_config.bak-$(date +%Y%m%d%H%M)
  sed -i -E 's/^\s*PermitRootLogin\s+yes/PermitRootLogin no/' /etc/ssh/sshd_config
  sshd -t && systemctl reload ssh
fi

log "2/5 Update paket sistem (400 update tertunda, 248 di antaranya security)"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get -y -o Dpkg::Options::=--force-confold full-upgrade

log "3/5 Aktifkan unattended-upgrades (security update otomatis, tanpa reboot otomatis)"
apt-get install -y unattended-upgrades
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
cat > /etc/apt/apt.conf.d/52interdispo-unattended <<'CONF'
Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
CONF
systemctl enable --now unattended-upgrades

log "4/5 Firewall host (ufw): hanya SSH, HTTP, HTTPS"
# Catatan: port yang dipublish Docker (80/443 milik Caddy) tidak diatur ufw; akses langsung
# non-Cloudflare ke 80/443 diputus oleh Caddy (snippet cloudflare_only).
ufw default deny incoming
ufw default allow outgoing
ufw limit ${SSH_PORT}/tcp comment 'ssh'
ufw allow 80/tcp comment 'http (Caddy)'
ufw allow 443/tcp comment 'https (Caddy)'
ufw allow 443/udp comment 'http3 (Caddy)'
ufw --force enable
ufw status verbose

log "5/5 fail2ban sshd"
systemctl is-active fail2ban && fail2ban-client status sshd || echo "fail2ban tidak aktif, periksa."

if [[ -f /var/run/reboot-required ]]; then
  log "SELESAI. Kernel baru menunggu reboot. Reboot di jam sepi:  sudo reboot"
  log "Setelah reboot: cek 'docker ps' (semua container restart: unless-stopped) dan buka https://www.interdispo.co.id"
else
  log "SELESAI. Tidak perlu reboot."
fi
