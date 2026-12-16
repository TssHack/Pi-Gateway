#!/bin/bash
set -eu
exec unshare --mount --net --propagation private bash <<'TEST'
set -eu
D=/var/lib/pi-panel
mount -t tmpfs tmpfs "$D"
mount -t tmpfs tmpfs /run/pi-panel
mount -t tmpfs tmpfs /etc/piwg
echo az >/etc/piwg/selected
touch /etc/piwg/az.conf
echo '{"devices":{"27":{"name":"own-device","mac":"02:00:00:00:00:27","rx":1024,"tx":500,"mode":"direct","cap":2048,"hours":{}},"28":{"name":"other-device","mac":"02:00:00:00:00:28","rx":4646,"mode":"direct","hours":{}}},"events":[]}' >"$D/db.json"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=TEST' -addext 'subjectAltName=IP:192.168.77.1' -keyout "$D/key.pem" -out "$D/cert.pem" 2>/dev/null
openssl rand -hex 18 | /opt/pi-panel/panel set-admin sample
ip netns add pi-user-check
trap 'if [[ -n ${pid:-} ]]; then kill "$pid" || true; wait "$pid" || true; fi; ip netns del pi-user-check' EXIT
ip link add wlan0 type veth peer name client netns pi-user-check
ip addr add 192.168.77.1/24 dev wlan0
ip link set wlan0 up
ip -n pi-user-check link set client address 02:00:00:00:00:27
ip -n pi-user-check addr add 192.168.77.27/24 dev client
ip -n pi-user-check addr add 192.168.77.28/24 dev client
ip -n pi-user-check link set client up
/opt/pi-panel/panel init
/opt/pi-panel/panel &
pid=$!
sleep 2
for i in 27 28; do
 ip netns exec pi-user-check curl --interface 192.168.77.$i -fsS --cacert "$D/cert.pem" -H 'X-Pi: 1' -H 'X-Forwarded-For: 192.168.77.28' -d '{"peer":"192.168.77.28","id":"28","op":"state"}' https://192.168.77.1/me >"$D/result$i"
done
python3 - <<'PY'
import json
a,b=[json.load(open('/var/lib/pi-panel/result'+i)) for i in ('27','28')]
print(a,b)
assert a['name']=='own-device' and a['cap']-a['rx']-a['tx']==524
assert b['mode']=='pending' and not {'name','rx','cap','hours'}.intersection(b)
assert all(not {'devices','leases','events','mac','profiles'}.intersection(v) for v in (a,b))
print('Device isolation and remaining quota OK')
PY
TEST
