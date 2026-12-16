#!/bin/bash
set -eu
# Run in a private network AND mount namespace. Hide all live state.
exec unshare --mount --net --propagation private bash <<'TEST'
set -eu
mount -t tmpfs tmpfs /var/lib/pi-panel
mount -t tmpfs tmpfs /run/pi-panel
cat >/var/lib/pi-panel/db.json <<'DATA'
{"devices":{"199":{"name":"Test","mac":"02:00:00:00:00:ab","mode":"vpn","speed":10,"cap":1024,"until":0,"hours":{}},"198":{"name":"Proxy","mac":"02:00:00:00:00:ac","mode":"proxy","cap":2048,"hours":{}}},"events":[]}
DATA
/opt/pi-panel/panel init
ip netns add panel-tx
ip netns add panel-rx
trap 'ip netns del panel-tx; ip netns del panel-rx' EXIT
ip link add wlan0 type veth peer name client netns panel-tx
ip link add piwg type veth peer name server netns panel-rx
ip addr add 192.168.77.1/24 dev wlan0
ip addr add 192.0.2.1/24 dev piwg
ip link set wlan0 up
ip link set piwg up
ip -n panel-tx link set client address 02:00:00:00:00:ab
ip -n panel-tx addr add 192.168.77.199/24 dev client
ip -n panel-tx addr add 192.168.77.198/24 dev client
ip -n panel-tx link set client up
ip -n panel-tx route add default via 192.168.77.1
ip -n panel-rx addr add 192.0.2.2/24 dev server
ip -n panel-rx link set server up
ip -n panel-rx route add default via 192.0.2.1
nft list chain inet pi_admin transit
sysctl -qw net.ipv4.ip_forward=1
if ip netns exec panel-tx ping -c1 -W1 -I 192.168.77.198 192.0.2.2; then exit 1; fi
ip netns exec panel-tx ping -i 0.1 -c9 -W1 192.0.2.2 || true
nft -j list set inet pi_admin rxtop199
nft list quota inet pi_admin q199
nft list counters
nft list counter inet pi_admin rx199 | grep 'packets 6 bytes 504'
nft list counter inet pi_admin tx199 | grep 'packets 6 bytes 504'
echo 'Quota and deny checks passed'
TEST
