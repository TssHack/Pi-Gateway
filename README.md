<div align="center">

<img src="https://cdn.simpleicons.org/raspberrypi/C51A4A" alt="Raspberry Pi" width="76" height="76" />

# Pi Gateway

### Single-Binary Wi-Fi Gateway, Automatic Captive Portal & Multi-Protocol VPN/Proxy Router for Raspberry Pi

[![Release](https://img.shields.io/github/v/release/TssHack/Pi-Gateway?style=for-the-badge&logo=github&color=6C4DF5)](https://github.com/TssHack/Pi-Gateway/releases)
[![Build](https://img.shields.io/github/actions/workflow/status/TssHack/Pi-Gateway/release.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI%20%2F%20Release)](https://github.com/TssHack/Pi-Gateway/actions)
[![Raspberry Pi](https://img.shields.io/badge/Raspberry%20Pi-ARM64-A22846?style=for-the-badge&logo=raspberrypi&logoColor=white)](https://www.raspberrypi.com/)
[![C++20](https://img.shields.io/badge/C%2B%2B20-Single%20Binary-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)](panel.cpp)
[![React 19](https://img.shields.io/badge/React%2019-Embedded%20UI-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](src/)
[![License](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

[Features](#key-features) •
[Screenshots](#interface-showcase) •
[Hardware](#hardware-deployment) •
[Architecture](#security--architecture) •
[Installation](#installation) •
[Testing](#testing)

</div>

---

## Overview

**Pi Gateway** transforms a Raspberry Pi into a hardened, managed Wi-Fi hotspot and multi-protocol VPN/Proxy router.

The entire **C++20** control daemon, TLS/HTTP server, and both offline **React 19** interfaces (Admin Panel, Personal Portal, CSS, and local `AradVF` variable font) are embedded into **one self-contained ~965 KB executable (`panel`)**. At runtime, it requires **no Node.js**, **no external web directory**, and **no internet access** for UI assets.

---

## Interface Showcase

### Admin Panel & Personal Portal (Desktop)

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Admin Dashboard</strong><br /><br />
      <img src="docs/images/admin-dashboard.jpg" alt="Pi Gateway Admin Dashboard" width="100%" />
    </td>
    <td align="center" width="50%">
      <strong>Personal Portal (Dark Mode)</strong><br /><br />
      <img src="docs/images/portal-desktop.jpg" alt="Pi Gateway Personal Portal Desktop" width="100%" />
    </td>
  </tr>
</table>

### Live Mobile Experience (Captive Portal on iOS)

<div align="center">
  <img src="docs/images/portal-mobile.jpg" alt="Pi Gateway Mobile Personal Portal on iPhone" width="320" />
  <br />
  <sub>Real-time quota gauge, bandwidth breakdown, and usage chart on <code>192.168.77.1</code></sub>
</div>

---

## Hardware Deployment

Built and tested in production on a **Raspberry Pi 4 Model B** running 64-bit Debian / Raspberry Pi OS (`aarch64`) with Ethernet WAN (`eth0`) and onboard Wi-Fi AP (`wlan0`).

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Enclosed Gateway in Operation</strong><br /><br />
      <img src="docs/images/hardware-case.jpg" alt="Raspberry Pi 4 Gateway in White Case" width="100%" />
    </td>
    <td align="center" width="50%">
      <strong>Raspberry Pi 4 Model B Setup</strong><br /><br />
      <img src="docs/images/hardware-board.jpg" alt="Raspberry Pi 4 Model B Hardware" width="100%" />
    </td>
  </tr>
</table>

---

## Key Features

| Category | Capabilities |
| :--- | :--- |
| **Single Binary** | All HTML, JS, CSS, and `AradVF.woff2` font files are compiled directly into `.rodata` via `.incbin` — deploy a single ~1 MB executable. |
| **Bilingual & Dark/Light UI** | Instant **Persian (RTL) / English (LTR)** language toggle and **Dark / Light theme** switcher across both the Admin Panel and Personal Portal. |
| **Automatic Captive Portal** | Transparent `nftables` HTTP interception for unauthorized clients + **DHCP Option 114 (RFC 8910)** in `dnsmasq` for instant sign-in sheets on Android, iOS, macOS, and Windows. |
| **Access Request Workflow** | Pending, blocked, expired, or quota-exhausted users can submit their name and an optional note directly from the personal portal. Admins see live request cards with one-click pre-filled approval or dismissal. |
| **V2Ray / Xray / Sing-box & Subscriptions** | Native share-link & **Subscription URL** parser for **`vless://` (XTLS-Reality & Vision)**, **`vmess://`**, **`trojan://`**, **`ss://`**, **`hysteria2://`**, **`tuic://`**, or raw Sing-box JSON — complete with subscription traffic/expiry gauges and one-click node import. |
| **Ping, Auto-Failover & Bypass Rules** | Built-in TCP/ICMP latency tester (single, tunnel, or Ping All), **automatic fallback to Direct WAN** if the VPN tunnel drops (with automatic recovery), and custom **Bypass / Ignore Rules** for domains and IP/CIDR ranges. |
| **Plug & Play Portability** | Automatically detects the upstream modem gateway for DNS and binds the admin panel to `0.0.0.0:8443` (always reachable at `https://192.168.77.1:8443/` or any private `eth0` IP). |
| **WireGuard & OpenVPN** | Import `.conf` and inline `.ovpn` profiles with strict allowlist sanitization, config validation, and automatic rollback if handshake/routing fails. |
| **Shared Proxy Mode** | Route individual devices through an upstream **SOCKS5** or **HTTP CONNECT** server via `redsocks` (sandboxed with systemd `DynamicUser` & `LoadCredential`). |
| **Per-Device Controls** | Four routing modes (`VPN`, `Direct`, `Proxy`, `Blocked`), static DHCP reservations (`192.168.77.2`–`199`), smart MB/GB quotas with presets, independent upload/download speed limits (`Mbps`), and expiration timestamps. |
| **Split Tunneling & Analytics** | Automatic `.ir` domain bypass over `eth0` (`dnsmasq` + `nftset`), 24h / 7d / 30d usage charts, per-device top destination IPs (no payload or URL logging), and CSV export. |
| **Privacy-First Portal** | Zero-login personal status page verified strictly against kernel ARP (`IP` + `MAC` on `wlan0`); clients can never inspect any other device's data. |

---

## Security & Architecture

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

* **Privilege Separation:** The web server binds sockets and immediately drops privileges to `nobody`; all privileged system operations run exclusively in the parent process over an `AF_UNIX` socketpair.
* **Hardened Authentication:** `PBKDF2-HMAC-SHA256` (600,000 iterations), constant-time verification (`CRYPTO_memcmp`), memory zeroing (`OPENSSL_cleanse`), per-IP rate limiting, and `__Host-pi` cookies (`Secure; HttpOnly; SameSite=Strict`).
* **Zero Shell Injection:** System utilities execute via `fork` + `execvp` without invoking a shell. Uploaded VPN profiles pass strict allowlist validation and `sing-box check` before activation.
* **Transactional Rollback:** Any failure during VPN switching, Wi-Fi reconfiguration, proxy setup, or firewall reload automatically restores the previous working state.
* **Systemd Sandboxing:** Units enforce `ProtectHome`, `PrivateTmp`, `NoNewPrivileges`, `UMask=0077`, `DynamicUser`, and `LoadCredential`.

---

## Installation

### 1. Prerequisites (Raspberry Pi OS / Debian 64-bit)

```sh
sudo apt-get update
sudo apt-get install --no-install-recommends \
  g++ make libmicrohttpd-dev libjson-c-dev libssl-dev \
  openvpn wireguard-tools nftables dnsmasq-base iw curl openssl
```

Optional upstream proxy (`redsocks`) and V2Ray / Sing-box core (`linux-arm64`):

```sh
# Redsocks for shared SOCKS5 / HTTP CONNECT mode
apt-get download redsocks
dpkg-deb -x redsocks_*.deb unpack

# Sing-box for VLESS / VMess / Trojan / Shadowsocks / Hysteria2 / TUIC
VER=1.14.9
curl -fSL -o sb.tar.gz "https://github.com/SagerNet/sing-box/releases/download/v${VER}/sing-box-${VER}-linux-arm64.tar.gz"
tar -xzf sb.tar.gz
sudo install -m 755 "sing-box-${VER}-linux-arm64/sing-box" /opt/pi-panel/sing-box
```

### 2. Build & Install

Download a prebuilt single binary from [GitHub Releases](https://github.com/TssHack/Pi-Gateway/releases) or compile directly from source:

```sh
# Build frontend bundles (only required after editing src/)
npm ci
npm run build

# Compile the single self-contained binary (embeds all web assets)
make

# Install systemd services and firewall configuration
sudo bash install.sh
```

### 3. Update Admin Password

```bash
sudo -v
read -rsp 'New password: ' pass; echo
printf '%s\n' "$pass" | sudo -n /opt/pi-panel/panel set-admin ehsan && sudo -n systemctl restart pi-panel
unset pass
```

### 4. Verify Local TLS Certificate Fingerprint

```sh
sudo openssl x509 -in /var/lib/pi-panel/cert.pem -noout -fingerprint -sha256
```

---

## Testing

```sh
# C++ privacy boundary & VPN config sanitizer tests
make test

# Frontend & responsive layout tests (Playwright + Chromium)
npm test

# Isolated mount & network namespace firewall/portal tests (on Raspberry Pi)
sudo bash test-firewall.sh
sudo bash test-portal.sh
```

---

## Network Endpoints

| Interface | Address | Description |
| :--- | :--- | :--- |
| **Personal Portal** | `http://192.168.77.1/` / `https://192.168.77.1/` | Auto-opens via captive portal upon Wi-Fi connection |
| **Admin Panel** | `https://192.168.77.1:8443/` or `https://<eth0-ip>:8443/` | Session-authenticated management dashboard (works on any upstream modem) |

---

## Author & License

<div align="center">

Built by **Ehsan Fazli** — [@TssHack](https://github.com/TssHack)

Licensed under the [MIT License](LICENSE).

</div>
