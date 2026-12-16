<div align="center">

# Pi Gateway

**A lightweight, single-binary Wi-Fi gateway, captive portal, and multi-protocol VPN/Proxy router for Raspberry Pi.**

[![Release](https://img.shields.io/github/v/release/TssHack/Pi-Gateway?style=flat-square&color=6C4DF5)](https://github.com/TssHack/Pi-Gateway/releases)
[![Build](https://img.shields.io/github/actions/workflow/status/TssHack/Pi-Gateway/release.yml?style=flat-square&label=build)](https://github.com/TssHack/Pi-Gateway/actions)
[![C++20](https://img.shields.io/badge/Backend-C%2B%2B20-00599C?style=flat-square&logo=cplusplus)](panel.cpp)
[![React 19](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=flat-square&logo=react&logoColor=000)](src/)
[![nftables](https://img.shields.io/badge/Firewall-nftables-2E7D32?style=flat-square)](panel.cpp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

</div>

---

## Overview

**Pi Gateway** turns a Raspberry Pi into a managed Wi-Fi hotspot with per-device routing, quotas, speed limits, an automatic captive portal, and multi-protocol VPN/Proxy support.

The entire backend (`C++20`) and both offline Persian RTL web interfaces (`React 19`, CSS, and local `AradVF` variable font) are compiled into a **single self-contained executable (`panel`, ~965 KB on ARM64)**. No Node.js runtime, external CDN, or static web directory is required on the device.

---

## Key Features

### Captive Portal & Access Requests
* **Automatic Captive Portal:** Unapproved, blocked, expired, or quota-exhausted Wi-Fi clients have HTTP probes intercepted by `nftables` and redirected to `http://192.168.77.1/`, paired with **DHCP Option 114 (RFC 8910)** in `dnsmasq` for instant sign-in popups on Android, iOS, macOS, and Windows.
* **User Access Requests:** New or expired clients can submit their name and an optional note directly from the personal portal. Requests appear immediately in the Admin Panel with one-click approval (pre-filled with MAC, IP, and name) or dismissal.

### Multi-Protocol VPN & Proxy Routing
* **V2Ray / Xray / Sing-box:** Paste standard share links directly (`vless://` with **XTLS-Reality** & Vision, `vmess://`, `trojan://`, `ss://`, `hysteria2://` / `hy2://`, `tuic://`) or raw Sing-box JSON. Runs through a unified TUN interface (`piwg`) so quotas, speed limits, and split tunneling work identically across all protocols.
* **WireGuard & OpenVPN:** Import `.conf` and inline `.ovpn` profiles with strict allowlist sanitization and automatic rollback if a tunnel fails to establish.
* **Shared Proxy Mode:** Route selected devices over an upstream **SOCKS5** or **HTTP CONNECT** proxy via `redsocks` (sandboxed with systemd `DynamicUser` and `LoadCredential`).
* **Split Tunneling:** Route `.ir` domains directly through `eth0` using `dnsmasq` + `nftset`.

### Per-Device Control & Analytics
* **Four Routing Modes:** `VPN Tunnel`, `Direct (WAN)`, `Shared Proxy`, or `Blocked` per device.
* **Static DHCP Leases:** Reserve static IPs (`192.168.77.2`–`199`) bound to MAC addresses while keeping unapproved devices in an isolated temporary pool (`200`–`249`).
* **Smart Quotas & Limits:** Automatic MB/GB formatting, quick quota presets, independent upload/download speed limits (`Mbps`), and local-time access expiration.
* **Usage Reports:** 24-hour, 7-day, and 30-day usage charts, per-device top destination IPs (no packet payloads or URLs stored), and CSV export.
* **Privacy-First Personal Portal:** Zero-login status page for Wi-Fi clients matched strictly by kernel ARP (`IP` + `MAC` on `wlan0`); devices can never view another client's data.

---

## Security Architecture

```text
  [ Wi-Fi Clients (wlan0) ]                 [ Admin LAN (eth0) ]
     192.168.77.0/24                           192.168.1.0/24
            │                                         │
   HTTP :80 (Captive) / HTTPS :443              HTTPS :8443 (TLS)
            └───────────────┐         ┌───────────────┘
                            ▼         ▼
         ┌───────────────────────────────────────────────┐
         │  Unprivileged Web Process (user: nobody)      │
         │  libmicrohttpd · TLS · Embedded .rodata UI    │
         └──────────────────────┬────────────────────────┘
                                │ AF_UNIX socketpair
         ┌──────────────────────▼────────────────────────┐
         │  Privileged Controller Process (root)         │
         │  nftables · dnsmasq · nmcli                   │
         │  WireGuard · OpenVPN · sing-box · redsocks    │
         └───────────────────────────────────────────────┘
```

* **Privilege Separation:** The HTTP/TLS server drops privileges to `nobody` after binding sockets and communicates with the `root` controller over a private `AF_UNIX` socketpair.
* **Hardened Authentication:** `PBKDF2-HMAC-SHA256` (600,000 iterations), constant-time digest comparison (`CRYPTO_memcmp`), memory cleansing (`OPENSSL_cleanse`), per-IP login rate limiting, and `__Host-pi` cookies (`Secure; HttpOnly; SameSite=Strict`).
* **Injection Prevention:** All system commands run via `fork` + `execvp` without a shell. VPN configs pass through an allowlist sanitizer and `sing-box check` before activation.
* **Transactional Rollback:** Failed VPN switches, Wi-Fi updates, proxy changes, or firewall updates automatically revert to the last known good state.
* **Systemd Sandboxing:** Services use `ProtectHome`, `PrivateTmp`, `NoNewPrivileges`, `UMask=0077`, `DynamicUser`, and `LoadCredential`.

---

## Installation

### Prerequisites (Raspberry Pi OS / Debian 64-bit)

```sh
sudo apt-get update
sudo apt-get install --no-install-recommends \
  g++ make libmicrohttpd-dev libjson-c-dev libssl-dev \
  openvpn wireguard-tools nftables dnsmasq-base iw curl openssl
```

Optional upstream proxy (`redsocks`) and V2Ray/Sing-box core (`linux-arm64`):

```sh
# Redsocks for shared SOCKS5/HTTP proxy mode
apt-get download redsocks
dpkg-deb -x redsocks_*.deb unpack

# Sing-box for VLESS / VMess / Trojan / Shadowsocks / Hysteria2 / TUIC
VER=1.14.9
curl -fSL -o sb.tar.gz "https://github.com/SagerNet/sing-box/releases/download/v${VER}/sing-box-${VER}-linux-arm64.tar.gz"
tar -xzf sb.tar.gz
sudo install -m 755 "sing-box-${VER}-linux-arm64/sing-box" /opt/pi-panel/sing-box
```

### Build & Deploy

You can download a prebuilt single binary from [GitHub Releases](https://github.com/TssHack/Pi-Gateway/releases) or build from source:

```sh
# 1. Build frontend bundles (only needed if modifying src/)
npm ci
npm run build

# 2. Compile single self-contained binary (embeds all UI assets)
make

# 3. Install systemd units and firewall rules
sudo bash install.sh
```

### Changing the Admin Password

```bash
sudo -v
read -rsp 'New password: ' pass; echo
printf '%s\n' "$pass" | sudo -n /opt/pi-panel/panel set-admin ehsan && sudo -n systemctl restart pi-panel
unset pass
```

### Verifying the Local TLS Certificate Fingerprint

```sh
sudo openssl x509 -in /var/lib/pi-panel/cert.pem -noout -fingerprint -sha256
```

---

## Testing

```sh
# C++ privacy boundary & config sanitizer tests
make test

# Frontend & responsive layout tests (Playwright + Chromium)
npm test

# Isolated namespace firewall & portal tests (run on Raspberry Pi)
sudo bash test-firewall.sh
sudo bash test-portal.sh
```

---

## Endpoints

| Interface | URL | Notes |
| :--- | :--- | :--- |
| **Personal Portal (Wi-Fi)** | `http://192.168.77.1/` or `https://192.168.77.1/` | Auto-opens via captive portal on connect |
| **Admin Panel** | `https://192.168.1.118:8443/` | HTTPS with session auth |

---

## Author

Developed by **Ehsan Fazli** — [@TssHack](https://github.com/TssHack)

## License

This project is licensed under the [MIT License](LICENSE).
