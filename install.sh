#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
[[ $(id -u) == 0 && -x panel && -d /etc/piwg ]]
install -d -m755 /opt/pi-panel
install -d -m711 /var/lib/pi-panel
if [[ ! -e /root/before-pi-panel ]]; then
 cp -a /etc/piwg /root/before-pi-panel
fi
install -m 755 panel /opt/pi-panel/
install -m 755 unpack/usr/sbin/redsocks /opt/pi-panel/
D=/var/lib/pi-panel
if [[ ! -f $D/credentials ]]; then
 read -rsp 'Admin password (10+ characters): ' pass
 echo
 printf '%s\n' "$pass" | /opt/pi-panel/panel set-admin ehsan
 unset pass
fi
if [[ ! -f $D/key.pem ]]; then
 openssl req -x509 -newkey rsa:2048 -nodes -days 730 -subj '/CN=Pi Gateway' -addext 'subjectAltName=IP:192.168.77.1,IP:192.168.1.118,IP:127.0.0.1' -keyout "$D/key.pem" -out "$D/cert.pem" 2>/dev/null
fi
install -m 700 gateway-run /etc/piwg/run
sed -e '/meta mark 0x77 ip daddr @direct counter accept/a\  iifname "wlan0" ip saddr 192.168.77.0/24 oifname "eth0" meta mark 0x78 counter accept' /root/before-pi-panel/gateway.nft > /etc/piwg/gateway.nft
sed 's/^dhcp-range=.*/dhcp-range=192.168.77.200,192.168.77.249,255.255.255.0,2h/' /root/before-pi-panel/dns > /etc/piwg/dns
echo 'dhcp-hostsfile=/var/lib/pi-panel/hosts' >> /etc/piwg/dns
echo 'dhcp-option=114,http://192.168.77.1/' >> /etc/piwg/dns
touch "$D/hosts"; chmod 644 "$D/hosts"
dnsmasq --test -C /etc/piwg/dns
install -d -m755 /etc/systemd/system/pi-gateway.service.d
cat >/etc/systemd/system/pi-gateway.service.d/guard.conf <<'EOF'
[Unit]
Requires=pi-guard.service
After=pi-guard.service
EOF
cat >/etc/systemd/system/pi-guard.service <<'EOF'
[Unit]
Description=Default deny and per-client counters
Before=pi-gateway.service
[Service]
Type=oneshot
ExecStart=/opt/pi-panel/panel init
RemainAfterExit=yes
EOF
cat >/etc/systemd/system/pi-panel.service <<'EOF'
[Unit]
Description=Pi Gateway admin
Requires=pi-guard.service
After=pi-guard.service pi-gateway.service
[Service]
ExecStart=/opt/pi-panel/panel
Restart=on-failure
RestartSec=3
ProtectHome=true
PrivateTmp=true
NoNewPrivileges=yes
UMask=0077
[Install]
WantedBy=multi-user.target
EOF
cat >/etc/systemd/system/pi-upstream.service <<'EOF'
[Unit]
After=pi-gateway.service
[Service]
DynamicUser=yes
LoadCredential=upstream:/var/lib/pi-panel/proxy
ExecStart=/opt/pi-panel/redsocks -c %d/upstream
ProtectHome=yes
PrivateTmp=yes
NoNewPrivileges=yes
Restart=on-failure
RestartSec=5
[Install]
WantedBy=multi-user.target
EOF
chmod 644 /etc/systemd/system/pi-{guard,panel,upstream}.service /etc/systemd/system/pi-gateway.service.d/guard.conf
systemctl daemon-reload
systemctl start pi-guard
systemctl restart pi-gateway
systemctl enable pi-panel
systemctl restart pi-panel
sleep 3
systemctl is-active pi-guard pi-gateway pi-panel
curl --cacert "$D/cert.pem" -fsS https://192.168.1.118:8443/ >/dev/null
curl --cacert "$D/cert.pem" -fsS https://192.168.77.1/ >/dev/null
openssl x509 -in "$D/cert.pem" -noout -fingerprint -sha256
