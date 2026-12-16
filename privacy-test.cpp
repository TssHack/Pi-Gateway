// Exercise privacy boundaries with a synthetic snapshot. No live credentials
// needed.
#define main gateway_entry
#include "panel.cpp"
#undef main
#include <cassert>
int main() {
  Doc snapshot(parse(R"({
  "ssid":"Pi-Gateway","time":200,"handshake":150,"route":1,"wan":1,"selected":"az",
  "profiles":{"az":"WireGuard"},"events":[{"action":"private-event"}],
  "requests":{
   "02:00:00:00:00:99":{"name":"guest","note":"hello","ip":"192.168.77.200","time":190}
  },
  "devices":{
   "24":{"name":"first","mac":"02:00:00:00:00:01","rx":1024,"tx":5,"mode":"vpn","cap":2048,"hours":{"1":22},"top":{"192.0.2.1":100}},
   "25":{"name":"second","mac":"02:00:00:00:00:02","mode":"direct","rx":100000}
  }
 })"));
  string mine = personal(snapshot, "192.168.77.24", "02:00:00:00:00:01");
  Doc self(parse(mine));
  assert(n(self, "ready") == 1 && n(self, "rx") == 1024 &&
         n(self, "cap") == 2048);
  assert(n(get(self, "hours"), "1") == 22);
  for (auto key : {"mac", "devices", "profiles", "events", "top", "leases", "requests"})
    assert(!get(self, key));
  assert(mine.find("second") == string::npos && mine.find("guest") == string::npos);
  for (auto [address, mac] : vector<pair<string, string>>{
           {"192.168.77.24", ""},
           {"192.168.77.24", "02:00:00:00:00:02"},
           {"192.168.77.200", ""},
           {"192.168.77.200", "02:00:00:00:00:88"}}) {
    Doc unknown(parse(personal(snapshot, address, mac)));
    assert(s(unknown, "mode") == "pending" && !get(unknown, "hours") &&
           !get(unknown, "cap") && !get(unknown, "rx") &&
           !get(unknown, "name") && !get(unknown, "requested"));
  }
  Doc tempApproved(parse(personal(snapshot, "192.168.77.200", "02:00:00:00:00:02")));
  assert(s(tempApproved, "name") == "second" && s(tempApproved, "mode") == "direct");
  Doc requester(parse(personal(snapshot, "192.168.77.200", "02:00:00:00:00:99")));
  assert(s(requester, "mode") == "pending" && n(requester, "requested") == 1 &&
         s(requester, "requestName") == "guest" &&
         s(requester, "requestNote") == "hello");
  string sb = sanitizeSingbox(R"({"type":"vless","server":"1.2.3.4","server_port":443,"uuid":"11111111-1111-1111-1111-111111111111"})");
  assert(sb.find("\"interface_name\":\"piwg\"") != string::npos);
  bool rejected = false;
  try {
    sanitizeSingbox(R"({"type":"vless","server":"1.2.3.4","server_port":443,"tls":{"certificate_path":"/etc/shadow"}})");
  } catch (...) {
    rejected = true;
  }
  assert(rejected);
  cout << "Personal data boundary and sanitizer checks passed\n";
}
