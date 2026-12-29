#!/usr/bin/env bash
# Mare Liberum · make a fresh server into tiefe, the machine that opens pages in a browser (Ubuntu, as root). Safe to run again.
#   Google Chrome from its maker's repository (kept current every night), Node.js, a web server with TLS in front, a user without rights, and a wall around it.
#   The machine is told one thing when it is made: which branch of the sea's own code to follow (/etc/mare-tiefe/setup). No key and no password is in this file,
#   and nobody has to sign in here: tiefe/ and deploy/tiefe/ of that branch are what runs, looked at every two minutes (update.sh).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
ROOT=/srv/tiefe; BOOT=$ROOT/boot; HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$BOOT" "$ROOT/releases" /etc/mare-tiefe /var/lib/tiefe /var/lib/tiefe-ops
say() { echo "$(date -u +%FT%TZ) $*" | tee -a "$BOOT/status.txt"; }
apt_do() { local i; for i in 1 2 3 4 5; do apt-get -o DPkg::Lock::Timeout=600 "$@" && return 0; sleep 15; done; return 1; }
say "bootstrap: start on $(hostname), $(. /etc/os-release && echo "$PRETTY_NAME"), $(nproc) CPU, $(awk '/MemTotal/ {printf "%d MB", $2/1024}' /proc/meminfo)"
if ! swapon --show | grep -q .; then fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab && say "swap: 2 GB" || say "swap: not set"; fi

say "packages"
apt_do update -qq
apt_do install -y -qq ca-certificates curl jq git gnupg openssl ufw nftables unattended-upgrades fonts-liberation fonts-noto-core >/dev/null
if ! node -v 2>/dev/null | grep -q '^v2[2-9]\.'; then curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource.sh && bash /tmp/nodesource.sh >/dev/null 2>&1; apt_do install -y -qq nodejs >/dev/null; fi
say "node: $(node -v)"
if ! command -v caddy >/dev/null 2>&1; then
  apt_do install -y -qq debian-keyring debian-archive-keyring apt-transport-https >/dev/null 2>&1 || true
  if curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg && curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' -o /etc/apt/sources.list.d/caddy-stable.list && apt_do update -qq && apt_do install -y -qq caddy >/dev/null 2>&1; then :; else rm -f /etc/apt/sources.list.d/caddy-stable.list; apt_do update -qq; apt_do install -y -qq caddy >/dev/null; fi
fi
say "caddy: $(caddy version | head -1)"
if ! command -v google-chrome-stable >/dev/null 2>&1; then
  curl -fsSL https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor --yes -o /usr/share/keyrings/google-chrome.gpg
  echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] https://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list
  apt_do update -qq; apt_do install -y -qq google-chrome-stable >/dev/null
fi
say "browser: $(google-chrome-stable --version 2>/dev/null)"

id tiefe >/dev/null 2>&1 || useradd --system --home /var/lib/tiefe --shell /usr/sbin/nologin tiefe
chown -R tiefe:tiefe /var/lib/tiefe && chmod 750 /var/lib/tiefe
[ -f /etc/mare-tiefe/env ] || printf '%s\n' 'HOST=127.0.0.1' 'PORT=8790' 'TIEFE_ID=tiefe-1' 'TIEFE_STATE=/var/lib/tiefe' 'TIEFE_SEA=https://mareliberum.dev' 'TIEFE_AT_ONCE=2' > /etc/mare-tiefe/env

# sign-in: keys only; the company's firewall in front opens 80 and 443 and nothing else
mkdir -p /etc/ssh/sshd_config.d && printf '%s\n' 'PasswordAuthentication no' 'KbdInteractiveAuthentication no' 'PermitRootLogin prohibit-password' 'MaxAuthTries 3' 'X11Forwarding no' 'AllowAgentForwarding no' > /etc/ssh/sshd_config.d/00-mare.conf && { systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true; }
ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw --force enable >/dev/null; ufw limit 22/tcp >/dev/null 2>&1 || true
# what is installed keeps itself current, the browser above all: a page is read here by the newest one or by none
printf '%s\n' 'APT::Periodic::Update-Package-Lists "1";' 'APT::Periodic::Unattended-Upgrade "1";' 'APT::Periodic::AutocleanInterval "7";' > /etc/apt/apt.conf.d/20auto-upgrades
printf '%s\n' 'Unattended-Upgrade::Origins-Pattern { "site=deb.nodesource.com"; "site=dl.cloudsmith.io"; "site=dl.google.com"; };' 'Unattended-Upgrade::Automatic-Reboot "true";' 'Unattended-Upgrade::Automatic-Reboot-Time "04:20";' 'Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";' > /etc/apt/apt.conf.d/52mare-upgrades
systemctl enable --now unattended-upgrades >/dev/null 2>&1 || true
printf '%s\n' 'net.ipv4.tcp_syncookies=1' 'net.ipv4.conf.all.rp_filter=1' 'net.ipv4.conf.all.accept_redirects=0' 'net.ipv6.conf.all.accept_redirects=0' 'net.ipv4.conf.all.send_redirects=0' 'kernel.kptr_restrict=2' 'kernel.dmesg_restrict=1' 'vm.swappiness=10' > /etc/sysctl.d/60-mare.conf; sysctl -q -p /etc/sysctl.d/60-mare.conf >/dev/null 2>&1 || true
mkdir -p /etc/systemd/journald.conf.d && printf '%s\n' '[Journal]' 'SystemMaxUse=300M' 'MaxRetentionSec=14day' > /etc/systemd/journald.conf.d/mare.conf

install -m 755 "$HERE/update.sh" /usr/local/bin/tiefe-update
install -m 644 "$HERE/tiefe-update.service" "$HERE/tiefe-update.timer" /etc/systemd/system/
systemctl daemon-reload; systemctl enable caddy >/dev/null 2>&1
/usr/local/bin/tiefe-update || true
systemctl enable --now tiefe-update.timer >/dev/null 2>&1
say "bootstrap: done"
