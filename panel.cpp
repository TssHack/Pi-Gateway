#include <arpa/inet.h>
#include <bits/stdc++.h>
#include <fcntl.h>
#include <grp.h>
#include <json-c/json.h>
#include <microhttpd.h>
#include <netdb.h>
#include <openssl/crypto.h>
#include <poll.h>
#include <pwd.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/wait.h>
using namespace std;
using namespace std::string_literals;
namespace fs = std::filesystem;
using J = json_object *;
using I = long long;
using SS = vector<string>;
using Error = runtime_error;
void need(bool x, string m = "درخواست نامعتبر") {
  if (!x)
    throw Error(m);
}
J obj() { return json_object_new_object(); }
J get(J o, string k) { return json_object_object_get(o, k.c_str()); }
string s(J o, string k) {
  auto a = json_object_get_string(get(o, k));
  return a ? a : "";
}
I n(J o, string k) { return json_object_get_int64(get(o, k)); }
void put(J o, string k, J v) { json_object_object_add(o, k.c_str(), v); }
void setv(J o, string k, string v) {
  put(o, k, json_object_new_string(v.c_str()));
}
void num(J o, string k, I v) { put(o, k, json_object_new_int64(v)); }
string dump(J j) {
  return json_object_to_json_string_ext(j, JSON_C_TO_STRING_PLAIN);
}
struct Doc {
  J j;
  Doc(J x) : j(x) {}
  ~Doc() { json_object_put(j); }
  operator J() { return j; }
  Doc(const Doc &) = delete;
};
J parse(string t) {
  J v = json_tokener_parse(t.c_str());
  need(v && json_object_is_type(v, json_type_object));
  return v;
}
string readf(string p) {
  ifstream f(p);
  return string(istreambuf_iterator<char>(f), {});
}
string trim(string a) {
  auto x = a.find_first_not_of(" \n\r\t");
  return x == string::npos ? ""
                           : a.substr(x, a.find_last_not_of(" \r\n\t") - x + 1);
}
void writef(string p, string data) {
  string tmp = p + ".tmp";
  ofstream f(tmp);
  f << data;
  f.close();
  need(f.good() && !rename(tmp.c_str(), p.c_str()), "خطای ذخیره");
}
bool match(string a, string re) { return regex_match(a, regex(re)); }
string cmd(SS args, bool required = true) {
  int fd[2];
  need(!pipe2(fd, O_CLOEXEC));
  pid_t pid = fork();
  need(pid >= 0);
  if (!pid) {
    dup2(fd[1], 1);
    close(fd[0]);
    close(fd[1]);
    vector<char *> av;
    for (auto &a : args)
      av.push_back(a.data());
    av.push_back(nullptr);
    execvp(av[0], av.data());
    _exit(127);
  }
  close(fd[1]);
  string out;
  char b[8192];
  ssize_t z;
  while ((z = read(fd[0], b, sizeof b)) > 0)
    out.append(b, z);
  close(fd[0]);
  int status = 0;
  waitpid(pid, &status, 0);
  if (required && status)
    throw Error("اجرای " + args.front() + " موفق نبود");
  return trim(out);
}
string ip(string id) { return "192.168.77." + id; }
bool v4(string v) {
  in_addr x;
  return inet_pton(AF_INET, v.c_str(), &x) == 1;
}
const string home = "/etc/piwg/", dir = "/var/lib/pi-panel/",
             live = "/run/pi-panel/";
J db, devices;
void save() { writef(dir + "db.json", dump(db)); }
void hosts() {
  string list;
  json_object_object_foreach(devices, id, d) {
    list += s(d, "mac") + "," + ip(id) + ",infinite\n";
  }
  writef(dir + "hosts", list);
  chmod((dir + "hosts").c_str(), 0644);
}
// Merge the active destination counters before replacing firewall objects.
void archiveTop() {
  json_object_object_foreach(devices, k, d) {
    (void)k;
    map<string, I> sums;
    for (string field : {"previous", "top"}) {
      J mapObj = get(d, field);
      if (!mapObj)
        continue;
      json_object_object_foreach(mapObj, addr, val) {
        sums[addr] += json_object_get_int64(val);
      }
    }
    vector<pair<I, string>> ranked;
    for (auto &[addr, b] : sums)
      ranked.emplace_back(b, addr);
    sort(ranked.rbegin(), ranked.rend());
    J prev = obj();
    for (size_t i = 0; i < min<size_t>(128, ranked.size()); ++i)
      num(prev, ranked[i].second, ranked[i].first);
    put(d, "previous", prev);
    put(d, "top", obj());
  }
}
void writeBypassDomains() {
  string out;
  if (J bp = get(db, "bypass")) {
    if (J doms = get(bp, "domains");
        doms && json_object_is_type(doms, json_type_array)) {
      for (size_t i = 0; i < json_object_array_length(doms); ++i) {
        const char *v = json_object_get_string(json_object_array_get_idx(doms, i));
        if (v && *v)
          out += string(v) + "\n";
      }
    }
  }
  if (out.empty())
    out = "ir\n";
  writef(dir + "bypass-domains", out);
  chmod((dir + "bypass-domains").c_str(), 0644);
}
bool validCidr(string s) {
  auto slash = s.find('/');
  if (slash == string::npos)
    return v4(s);
  string ipPart = s.substr(0, slash), maskPart = s.substr(slash + 1);
  if (!v4(ipPart) || !match(maskPart, "[0-9]{1,2}"))
    return false;
  int m = stoi(maskPart);
  return m >= 1 && m <= 32;
}
map<string, string> leaseIpsByMac() {
  map<string, string> res;
  istringstream dhcp(readf("/run/pi-gateway.leases"));
  string expires, mac, addr, name, cid;
  while (dhcp >> expires >> mac >> addr >> name >> cid) {
    if (v4(addr) && addr.starts_with("192.168.77.") && addr != "192.168.77.1")
      res[mac] = addr;
  }
  istringstream arp(readf("/proc/net/arp"));
  string ipaddr, type, flags, amac, mask, dev, hdr;
  getline(arp, hdr);
  while (arp >> ipaddr >> type >> flags >> amac >> mask >> dev) {
    if (dev == "wlan0" && flags == "0x2" && amac != "00:00:00:00:00:00" &&
        v4(ipaddr) && ipaddr.starts_with("192.168.77.") &&
        ipaddr != "192.168.77.1")
      res[amac] = ipaddr;
  }
  return res;
}
void rules() {
  string table = "destroy table inet pi_admin\ntable inet pi_admin {\n",
         classify, forward, proxy, in, out, allowedIps, bypassIps;
  auto liveIps = leaseIpsByMac();
  bool failover = false;
  if (J vs = get(db, "vpnSettings"))
    failover = n(vs, "failoverActive") != 0;
  if (J bp = get(db, "bypass")) {
    if (J ips = get(bp, "ips");
        ips && json_object_is_type(ips, json_type_array)) {
      for (size_t i = 0; i < json_object_array_length(ips); ++i) {
        const char *v = json_object_get_string(json_object_array_get_idx(ips, i));
        if (v && validCidr(v)) {
          if (!bypassIps.empty())
            bypassIps += ", ";
          bypassIps += v;
        }
      }
    }
  }
  if (!bypassIps.empty()) {
    table += "set bypass_ips { type ipv4_addr; flags interval; elements = { " +
             bypassIps + " }; }\n";
    classify += "ip daddr @bypass_ips meta mark set 0x78\n";
  }
  json_object_object_foreach(devices, k, d) {
    string id = k, addr = ip(id), mac = s(d, "mac"), mode = s(d, "mode");
    string effMode = (mode == "vpn" && failover) ? "direct" : mode;
    I used = n(d, "rx") + n(d, "tx"), cap = n(d, "cap"), speed = n(d, "speed");
    string liveIp = liveIps.count(mac) ? liveIps[mac] : "";
    bool hasAltIp = !liveIp.empty() && liveIp != addr;
    string ipExpr = hasAltIp ? "{ " + addr + ", " + liveIp + " }" : addr;
    string src = "ip saddr " + ipExpr + " ether saddr " + mac + " ",
           dst = "ip daddr " + ipExpr + " ";
    for (string m : {"rx", "tx"}) {
      table += "counter " + m + id + " { packets 0 bytes " +
               to_string(n(d, m)) + "; }\n";
      if (effMode != "proxy")
        table += "set " + m + "top" + id +
                 " { type ipv4_addr; flags dynamic,timeout; timeout 12h; size "
                 "512; counter; }\n";
    }
    if (effMode == "off" || (cap && used >= cap) ||
        (n(d, "until") && time(nullptr) >= n(d, "until")))
      continue;
    if (!allowedIps.empty())
      allowedIps += ", ";
    allowedIps += addr;
    if (hasAltIp)
      allowedIps += ", " + liveIp;
    string check;
    if (cap) {
      table += "quota q" + id + " { " + to_string(cap) + " bytes used " +
               to_string(used) + " bytes; }\n";
      check = "quota name q" + id + " ";
    }
    if (n(d, "until")) {
      time_t t = n(d, "until");
      char buf[30];
      strftime(buf, sizeof buf, "%Y-%m-%d %H:%M:%S", localtime(&t));
      check = "meta time < \"" + string(buf) + "\" " + check;
    }
    string speedRule = speed ? "limit rate over " + to_string(speed * 125000) +
                                   " bytes/second burst 128 kbytes drop\n"
                             : "";
    auto allow = [&](string cond, string m, string host) {
      string chain = "pass" + m + id;
      // A full/expired address set must never prevent an authorised packet.
      table += "chain " + chain + " {\n";
      if (effMode != "proxy")
        table += "update @" + m + "top" + id + " { ip " + host + " counter }\n";
      table += "accept\n}\n";
      return (speed ? cond + speedRule : "") + cond + check + "counter name " +
             m + id + " goto " + chain + "\n";
    };
    if (effMode == "direct")
      classify += src + "meta mark set 0x78\n";
    if (effMode == "proxy") {
      proxy +=
          src + "tcp dport != 53 fib daddr type != local redirect to :12345\n";
      in += allow(src + "tcp dport 12345 ct status dnat ", "tx", "daddr");
      out += allow(dst + "tcp sport 12345 ct status dnat ", "rx", "saddr");
      continue;
    }
    string wan = effMode == "direct" ? "\"eth0\"" : "{ \"eth0\", \"piwg\" }";
    forward +=
        allow("iifname \"wlan0\" oifname " + wan + " " + src, "tx", "daddr");
    forward += allow("oifname \"wlan0\" iifname " + wan +
                         " ct state established,related " + dst,
                     "rx", "saddr");
  }
  table += "set allowed { type ipv4_addr;" +
           (allowedIps.empty() ? ""s : " elements = { " + allowedIps + " };") +
           " }\n";
  table +=
      "chain routes {\n" + classify +
      "}\nchain pi_mark { type filter hook prerouting priority -149; policy "
      "accept;\niifname \"wlan0\" jump routes\n}\n";
  table += "chain redirects {\n" + proxy +
           "ip saddr != @allowed tcp dport 80 fib daddr type != local redirect "
           "to :80\n" +
           "}\nchain pi_redir { type nat hook prerouting priority -101; policy "
           "accept;\niifname \"wlan0\" jump redirects\n}\n";
  table += "chain transit { type filter hook forward priority -10; policy "
           "drop;\nct state invalid drop\n" +
           forward + "}\n";
  table += "chain wifi {\n" + in +
           "udp dport { 53, 67 } accept\ntcp dport { 53, 80, 443, 8443 } accept\nip "
           "protocol icmp accept\ndrop\n}\n";
  table +=
      "chain localin { type filter hook input priority -10; policy "
      "accept;\niifname \"wlan0\" jump wifi\n iifname \"eth0\" ip saddr != "
      "{ 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 } tcp dport 8443 drop\n "
      "iifname != \"lo\" tcp dport 12345 drop\n}\n";
  table +=
      "chain replies {\n" + out +
      "tcp sport 12345 drop\n}\nchain localout { type filter hook output "
      "priority -10; policy accept;\noifname \"wlan0\" jump replies\n}\n}\n";
  writef(live + "rules", table);
  cmd({"nft", "-f", live + "rules"});
  archiveTop();
}
void update() {
  Doc snap(parse(cmd({"nft", "-j", "list", "table", "inet", "pi_admin"})));
  J arr = get(snap, "nftables");
  need(arr && json_object_is_type(arr, json_type_array));
  I now = time(nullptr);
  json_object_object_foreach(devices, id, d) {
    (void)id;
    put(d, "top", obj());
    num(d, "exhausted", 0);
  }
  for (size_t i = 0; i < json_object_array_length(arr); ++i) {
    J entry = json_object_array_get_idx(arr, i), c = get(entry, "counter"),
      setobj = get(entry, "set");
    if (J q = get(entry, "quota")) {
      J d = get(devices, s(q, "name").substr(1));
      if (d && n(q, "used") >= n(q, "bytes"))
        num(d, "exhausted", 1);
    }
    if (c) {
      string name = s(c, "name"), way = name.substr(0, 2);
      J d = get(devices, name.substr(2));
      if (!d)
        continue;
      I next = n(c, "bytes"), diff = max<I>(0, next - n(d, way));
      num(d, way, next);
      if (diff) {
        J hist = get(d, "hours");
        string slot = to_string(now / 3600);
        num(hist, slot, n(hist, slot) + diff);
      }
    } else if (setobj) {
      string name = s(setobj, "name");
      if (name.size() < 6)
        continue;
      J d = get(devices, name.substr(5)), elems = get(setobj, "elem");
      if (!d || !elems)
        continue;
      J top = get(d, "top");
      for (size_t z = 0; z < json_object_array_length(elems); z++) {
        J el = get(json_object_array_get_idx(elems, z), "elem");
        string addr = s(el, "val");
        if (!v4(addr))
          continue;
        I b = n(get(el, "counter"), "bytes");
        num(top, addr, n(top, addr) + b);
      }
    }
  }
  json_object_object_foreach(devices, idx, dev) {
    (void)idx;
    J h = get(dev, "hours");
    vector<string> old;
    json_object_object_foreach(h, key, value) {
      (void)value;
      if (atoll(key) < now / 3600 - 24 * 31)
        old.push_back(key);
    }
    for (auto &k : old)
      json_object_object_del(h, k.c_str());
  }
}
string sanitize(string text, bool ov) {
  need(text.size() < 65536);
  istringstream input(text);
  string line, result, block, section;
  set<string> seen;
  const set<string> blocks = {"ca", "cert", "key", "tls-auth", "tls-crypt"};
  if (ov)
    result = "client\ndev piwg\ndev-type tun\nnobind\nremote-cert-tls "
             "server\nroute-nopull\nroute-noexec\nscript-security "
             "1\npersist-key\npersist-tun\nauth-nocache\n";
  while (getline(input, line)) {
    line = trim(line);
    if (line.empty() || line[0] == '#' || line[0] == ';')
      continue;
    if (!ov) {
      if (line == "[Interface]" || line == "[Peer]") {
        section = line;
        need(seen.insert(line).second);
        result += line + "\n";
        continue;
      }
      auto pos = line.find('=');
      need(pos != string::npos);
      string a = trim(line.substr(0, pos)), v = trim(line.substr(pos + 1));
      need(seen.insert(a).second);
      if (section == "[Interface]") {
        if (a == "Address") {
          auto p = v.find('/');
          need(v4(v.substr(0, p)) && p != string::npos);
          v = v.substr(0, p) + "/32";
        } else if (a == "DNS")
          need(v4(v));
        else if (a == "MTU")
          need(match(v, "1[2-4][0-9][0-9]") && stoi(v) >= 1280);
        else
          need(a == "PrivateKey" && match(v, "[A-Za-z0-9+/]{43}="));
      } else {
        need(section == "[Peer]");
        if (a == "Endpoint")
          need(match(v, "[a-zA-Z0-9][a-zA-Z0-9.-]{0,251}:[0-9]{1,5}") &&
               stoi(v.substr(v.rfind(':') + 1)) <= 65535);
        else if (a == "AllowedIPs") {
          need(v.find("0.0.0.0/0") != string::npos);
          v = "0.0.0.0/0";
        } else if (a == "PersistentKeepalive")
          need(match(v, "[0-9]{1,4}"));
        else
          need((a == "PublicKey" || a == "PresharedKey") &&
               match(v, "[A-Za-z0-9+/]{43}="));
      }
      result += a + " = " + v + "\n";
    } else {
      if (!block.empty()) {
        if (line == "</" + block + ">")
          block.clear();
        else
          need(line.size() < 200 && match(line, "[A-Za-z0-9+/= .:-]+"));
        result += line + "\n";
        continue;
      }
      if (line.front() == '<' && line.back() == '>') {
        block = line.substr(1, line.size() - 2);
        need(blocks.count(block) && seen.insert(block).second);
        result += line + "\n";
        continue;
      }
      if (match(line, "(client|nobind|persist-key|persist-tun|dev "
                      "tun|remote-cert-tls server|auth-nocache|resolv-retry "
                      "infinite|verb [0-9]|explicit-exit-notify( 1)?)"))
        continue;
      if (match(line, "remote [A-Za-z0-9][A-Za-z0-9.-]{0,251} [0-9]{1,5}( "
                      "(udp|tcp|tcp-client))?"))
        seen.insert("remote");
      else
        need(match(line,
                   "(proto (tcp-client|tcp|udp|udp4|tcp4-client)|key-direction "
                   "[01]|auth SHA(256|384|512)|cipher "
                   "AES-(128|256)-(GCM|CBC)|data-ciphers "
                   "[A-Z0-9:-]{1,120}|tls-version-min 1\\.[23])"),
             "گزینهٔ پشتیبانی‌نشده در OpenVPN");
      result += line + "\n";
    }
  }
  if (ov)
    need(block.empty() && seen.count("ca") && seen.count("remote") &&
             seen.count("key") && seen.count("cert"),
         "گواهی داخلی لازم است");
  else {
    for (string k : {"[Interface]", "[Peer]", "PrivateKey", "Address",
                     "PublicKey", "Endpoint", "AllowedIPs", "DNS"})
      need(seen.count(k), "تنظیمات ناقص WireGuard");
    if (!seen.count("MTU"))
      result.insert(result.find("[Peer]"), "MTU = 1280\n");
  }
  return result;
}
bool hasForbiddenKey(J node) {
  if (!node)
    return false;
  if (json_object_is_type(node, json_type_object)) {
    json_object_object_foreach(node, k, v) {
      string key(k);
      if (key == "certificate_path" || key == "key_path" ||
          key == "config_path" || key == "private_key_path" ||
          key == "ca_path")
        return true;
      if (hasForbiddenKey(v))
        return true;
    }
  } else if (json_object_is_type(node, json_type_array)) {
    for (size_t i = 0; i < json_object_array_length(node); ++i)
      if (hasForbiddenKey(json_object_array_get_idx(node, i)))
        return true;
  }
  return false;
}
string sanitizeSingbox(string text) {
  need(text.size() < 65536, "حجم پیکربندی زیاد است");
  Doc raw(parse(text));
  J out = nullptr;
  if (J outs = get(raw, "outbounds");
      outs && json_object_is_type(outs, json_type_array)) {
    for (size_t i = 0; i < json_object_array_length(outs); ++i) {
      J item = json_object_array_get_idx(outs, i);
      string t = s(item, "type");
      if (t != "direct" && t != "block" && t != "dns" && t != "selector" &&
          t != "urltest") {
        out = item;
        break;
      }
    }
  } else {
    out = raw;
  }
  need(out && json_object_is_type(out, json_type_object),
       "خروجی معتبر در پیکربندی پیدا نشد");
  static const set<string> allowedTypes = {
      "vless", "vmess", "trojan", "shadowsocks", "hysteria2",
      "tuic",  "socks", "http",   "wireguard"};
  string otype = s(out, "type");
  need(allowedTypes.count(otype), "پروتکل پشتیبانی نمی‌شود");
  need(!hasForbiddenKey(out), "فیلد غیرمجاز در پیکربندی");
  Doc cleanOut(parse(dump(out)));
  setv(cleanOut, "tag", "proxy");
  json_object_object_del(cleanOut, "detour");

  Doc cfg(obj());
  J log = obj();
  setv(log, "level", "warn");
  put(log, "timestamp", json_object_new_boolean(true));
  put(cfg, "log", log);

  J dns = obj();
  J dnsServers = json_object_new_array();
  J dnsRemote = obj();
  setv(dnsRemote, "tag", "remote");
  setv(dnsRemote, "type", "udp");
  setv(dnsRemote, "server", "1.1.1.1");
  setv(dnsRemote, "detour", "proxy");
  json_object_array_add(dnsServers, dnsRemote);
  J dnsDirect = obj();
  setv(dnsDirect, "tag", "direct");
  setv(dnsDirect, "type", "udp");
  setv(dnsDirect, "server", "1.1.1.1");
  json_object_array_add(dnsServers, dnsDirect);
  put(dns, "servers", dnsServers);
  setv(dns, "final", "remote");
  setv(dns, "strategy", "ipv4_only");
  put(cfg, "dns", dns);

  J inbounds = json_object_new_array();
  J tun = obj();
  setv(tun, "type", "tun");
  setv(tun, "tag", "tun-in");
  setv(tun, "interface_name", "piwg");
  J addrs = json_object_new_array();
  json_object_array_add(addrs, json_object_new_string("172.19.0.1/30"));
  put(tun, "address", addrs);
  num(tun, "mtu", 1280);
  put(tun, "auto_route", json_object_new_boolean(false));
  put(tun, "strict_route", json_object_new_boolean(false));
  setv(tun, "stack", "system");
  json_object_array_add(inbounds, tun);
  put(cfg, "inbounds", inbounds);

  J outbounds = json_object_new_array();
  json_object_array_add(outbounds, json_object_get(cleanOut));
  J directOut = obj();
  setv(directOut, "type", "direct");
  setv(directOut, "tag", "direct");
  json_object_array_add(outbounds, directOut);
  put(cfg, "outbounds", outbounds);

  J route = obj();
  setv(route, "default_interface", "eth0");
  setv(route, "default_domain_resolver", "direct");
  setv(route, "final", "proxy");
  put(cfg, "route", route);

  string rendered = dump(cfg);
  if (fs::exists("/opt/pi-panel/sing-box")) {
    string checkPath = "/tmp/pi-sb-check-" + to_string(getpid()) + ".json";
    writef(checkPath, rendered);
    try {
      cmd({"/opt/pi-panel/sing-box", "check", "-c", checkPath});
    } catch (...) {
      fs::remove(checkPath);
      throw Error("ساختار پیکربندی V2Ray / Sing-box نامعتبر است");
    }
    fs::remove(checkPath);
  }
  return rendered;
}
string selected() { return trim(readf(home + "selected")); }
bool profile(string p) { return match(p, "[a-z][a-z0-9_]{0,17}"); }
string pathFor(string p) {
  if (fs::exists(home + p + ".ovpn"))
    return home + p + ".ovpn";
  if (fs::exists(home + p + ".json"))
    return home + p + ".json";
  return home + p + ".conf";
}
string singboxProto(string p) {
  try {
    Doc cfg(parse(readf(home + p + ".json")));
    J outs = get(cfg, "outbounds");
    if (outs && json_object_is_type(outs, json_type_array) &&
        json_object_array_length(outs) > 0) {
      string t = s(json_object_array_get_idx(outs, 0), "type");
      if (t == "vless") return "VLESS";
      if (t == "vmess") return "VMess";
      if (t == "trojan") return "Trojan";
      if (t == "shadowsocks") return "Shadowsocks";
      if (t == "hysteria2") return "Hysteria2";
      if (t == "tuic") return "TUIC";
      if (t == "socks") return "SOCKS5";
      if (t == "http") return "HTTP";
      if (t == "wireguard") return "WireGuard (SB)";
    }
  } catch (...) {
  }
  return "V2Ray";
}
I measureTcpMs(const string &host, int port, int timeoutMs = 2000) {
  if (host.empty() || port <= 0 || port > 65535)
    return -1;
  addrinfo hints{}, *res = nullptr;
  hints.ai_family = AF_INET;
  hints.ai_socktype = SOCK_STREAM;
  string portStr = to_string(port);
  if (getaddrinfo(host.c_str(), portStr.c_str(), &hints, &res) != 0 || !res)
    return -1;
  int sock = socket(res->ai_family, SOCK_STREAM | SOCK_NONBLOCK | SOCK_CLOEXEC,
                    res->ai_protocol);
  if (sock < 0) {
    freeaddrinfo(res);
    return -1;
  }
  auto t0 = chrono::steady_clock::now();
  int rc = connect(sock, res->ai_addr, res->ai_addrlen);
  freeaddrinfo(res);
  I ms = -1;
  if (rc == 0) {
    ms = 1;
  } else if (errno == EINPROGRESS) {
    pollfd pfd{sock, POLLOUT, 0};
    if (poll(&pfd, 1, timeoutMs) > 0) {
      int err = 0;
      socklen_t elen = sizeof err;
      if (getsockopt(sock, SOL_SOCKET, SO_ERROR, &err, &elen) == 0 && err == 0) {
        auto dt = chrono::duration_cast<chrono::milliseconds>(
                      chrono::steady_clock::now() - t0)
                      .count();
        ms = max<I>(1, dt);
      }
    }
  }
  close(sock);
  return ms;
}
I measureIcmpMs(const string &host, const string &iface = "eth0") {
  if (host.empty() || !match(host, "[A-Za-z0-9][A-Za-z0-9.-]{0,251}"))
    return -1;
  string out = cmd({"ping", "-c", "1", "-W", "2", "-I", iface, host}, false);
  auto pos = out.find("time=");
  if (pos == string::npos)
    return -1;
  double val = atof(out.c_str() + pos + 5);
  return val > 0 ? max<I>(1, static_cast<I>(llround(val))) : -1;
}
I pingActiveTunnel() {
  if (cmd({"ip", "route", "show", "table", "10771"}, false).find("piwg") ==
      string::npos)
    return -1;
  string out = cmd({"curl", "--interface", "piwg", "--max-time", "3", "-fsSo",
                    "/dev/null", "-w", "%{time_total}",
                    "http://cp.cloudflare.com/generate_204"},
                   false);
  if (!out.empty()) {
    double secs = atof(out.c_str());
    if (secs > 0)
      return max<I>(1, static_cast<I>(llround(secs * 1000.0)));
  }
  return measureIcmpMs("1.1.1.1", "piwg");
}
pair<string, int> profileEndpoint(const string &id) {
  if (fs::exists(home + id + ".json")) {
    try {
      Doc cfg(parse(readf(home + id + ".json")));
      J outs = get(cfg, "outbounds");
      if (outs && json_object_is_type(outs, json_type_array) &&
          json_object_array_length(outs) > 0) {
        J o = json_object_array_get_idx(outs, 0);
        return {s(o, "server"), static_cast<int>(n(o, "server_port"))};
      }
    } catch (...) {
    }
  } else if (fs::exists(home + id + ".conf")) {
    istringstream in(readf(home + id + ".conf"));
    string line;
    while (getline(in, line)) {
      line = trim(line);
      if (line.starts_with("Endpoint")) {
        auto eq = line.find('=');
        if (eq == string::npos)
          continue;
        string v = trim(line.substr(eq + 1));
        auto col = v.rfind(':');
        if (col != string::npos)
          return {v.substr(0, col), atoi(v.substr(col + 1).c_str())};
      }
    }
  } else if (fs::exists(home + id + ".ovpn")) {
    istringstream in(readf(home + id + ".ovpn"));
    string line;
    while (getline(in, line)) {
      line = trim(line);
      if (line.starts_with("remote ")) {
        istringstream ls(line);
        string kw, host;
        int port = 1194;
        ls >> kw >> host >> port;
        return {host, port};
      }
    }
  }
  return {"", 0};
}
I pingProfile(const string &id) {
  auto [host, port] = profileEndpoint(id);
  if (host.empty())
    return -1;
  I ms = -1;
  if (fs::exists(home + id + ".json")) {
    string proto = singboxProto(id);
    if (proto != "Hysteria2" && proto != "TUIC" && proto != "WireGuard (SB)")
      ms = measureTcpMs(host, port, 2200);
  }
  if (ms < 0)
    ms = measureIcmpMs(host, "eth0");
  if (ms < 0 && port > 0)
    ms = measureTcpMs(host, port, 1800);
  return ms;
}
string fetchSubscription(const string &url) {
  need(url.size() >= 10 && url.size() <= 1024 &&
           (url.starts_with("https://") || url.starts_with("http://")) &&
           url.find_first_of(" \t\r\n") == string::npos,
       "نشانی اشتراک معتبر نیست");
  string hdrPath = live + "sub.hdr";
  string body = cmd({"curl", "-fsSL", "--max-time", "15", "--max-filesize",
                     "524288", "-A", "sing-box/1.14", "-D", hdrPath, url});
  string hdrs = readf(hdrPath);
  fs::remove(hdrPath);
  Doc out(obj());
  setv(out, "body", body);
  I upload = 0, download = 0, total = 0, expire = 0;
  string title;
  istringstream hs(hdrs);
  string line;
  while (getline(hs, line)) {
    line = trim(line);
    string low = line;
    for (char &c : low)
      c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
    if (low.starts_with("subscription-userinfo:")) {
      string val = line.substr(22);
      auto grab = [&](const string &k) -> I {
        auto p = val.find(k + "=");
        return p == string::npos ? 0 : atoll(val.c_str() + p + k.size() + 1);
      };
      upload = grab("upload");
      download = grab("download");
      total = grab("total");
      expire = grab("expire");
    } else if (low.starts_with("profile-title:")) {
      title = trim(line.substr(14));
    }
  }
  num(out, "upload", upload);
  num(out, "download", download);
  num(out, "total", total);
  num(out, "expire", expire);
  if (!title.empty())
    setv(out, "title", title);
  return dump(out);
}
void selectVpn(string p) {
  need(profile(p) && fs::exists(pathFor(p)));
  string prev = selected();
  writef(home + "selected", p + "\n");
  try {
    cmd({"systemctl", "restart", "pi-gateway"});
    bool isWg = fs::exists(home + p + ".conf");
    for (int i = 0; i < 30; i++) {
      sleep(1);
      if (cmd({"ip", "route", "show", "table", "10771"}, false).find("piwg") ==
          string::npos)
        continue;
      if (!isWg) {
        if (J vs = get(db, "vpnSettings")) {
          if (n(vs, "failoverActive")) {
            num(vs, "failoverActive", 0);
            rules();
          }
        }
        return;
      }
      if (i == 2)
        cmd({"ping", "-c", "1", "-W", "1", "-I", "piwg", "1.1.1.1"}, false);
      string hand = cmd({"wg", "show", "piwg", "latest-handshakes"}, false);
      auto tab = hand.find('\t');
      if (tab != string::npos && atoll(hand.substr(tab + 1).c_str()) > 0) {
        if (J vs = get(db, "vpnSettings")) {
          if (n(vs, "failoverActive")) {
            num(vs, "failoverActive", 0);
            rules();
          }
        }
        return;
      }
    }
  } catch (...) {
  }
  writef(home + "selected", prev + "\n");
  cmd({"systemctl", "restart", "pi-gateway"}, false);
  throw Error("اتصال تأیید نشد. پروفایل قبلی بازگردانده شد.");
}
string nm(string attr) {
  return cmd({"nmcli", "-e", "no", "-g", attr, "con", "show", "Pi-Gateway"});
}
void wifi(J r) {
  string name = s(r, "ssid"), band = s(r, "band"), pass = s(r, "pass");
  need(!name.empty() && name.size() <= 32 && name[0] != '-' &&
       name.find_first_of("\n\r\t") == string::npos &&
       (band == "a" || band == "bg"));
  need(pass.empty() || match(pass, "[ -~]{8,63}"),
       "رمز باید ۸ تا ۶۳ نویسهٔ انگلیسی باشد");
  string old = nm("802-11-wireless.ssid"), oldBand = nm("802-11-wireless.band"),
         oldPass = trim(readf(home + "wifi-pass"));
  if (pass.empty())
    pass = oldPass;
  auto apply = [](string name, string band, string key) {
    cmd({"nmcli", "con", "modify", "Pi-Gateway", "wifi.ssid", name, "wifi.band",
         band, "wifi.channel", band == "a" ? "36" : "6", "wifi-sec.psk", key});
    cmd({"nmcli", "-w", "20", "con", "up", "Pi-Gateway"});
  };
  try {
    apply(name, band, pass);
    writef(home + "wifi-pass", pass + "\n");
  } catch (...) {
    apply(old, oldBand, oldPass);
    throw;
  }
}
void proxy(J r) {
  string type = s(r, "type"), host = s(r, "host");
  I port = n(r, "port");
  need((type == "socks5" || type == "http-connect") && v4(host) && port > 0 &&
       port < 65536);
  string a = s(r, "user"), p = s(r, "pass");
  need(match(a, "[A-Za-z0-9_.@-]{0,64}") &&
       match(p, "[A-Za-z0-9_.@!#$%+=:-]{0,96}"));
  string conf = "base { log_debug = off; log_info = off; log = \"stderr\"; "
                "daemon = off; redirector = iptables; }\nredsocks { local_ip = "
                "192.168.77.1; local_port = 12345; ip = " +
                host + "; port = " + to_string(port) + "; type = " + type +
                "; ";
  if (a.size())
    conf += "login = \"" + a + "\"; password = \"" + p + "\"; ";
  conf += "}\n";
  string prev = readf(dir + "proxy");
  writef(dir + "proxy", conf);
  try {
    cmd({"/opt/pi-panel/redsocks", "-t", "-c", dir + "proxy"});
    cmd({"systemctl", "enable", "pi-upstream"});
    cmd({"systemctl", "restart", "pi-upstream"});
    sleep(1);
    cmd({"systemctl", "is-active", "pi-upstream"});
  } catch (...) {
    writef(dir + "proxy", prev);
    if (prev.size())
      cmd({"systemctl", "restart", "pi-upstream"}, false);
    else
      cmd({"systemctl", "disable", "--now", "pi-upstream"}, false);
    throw;
  }
  J v = obj();
  setv(v, "type", type);
  setv(v, "host", host);
  num(v, "port", port);
  put(db, "proxy", v);
}
void change(J r) {
  string action = s(r, "op"), id = s(r, "id");
  if (action == "device" || action == "delete" || action == "reset") {
    need(match(id, "[1-9][0-9]{0,2}") && stoi(id) >= 2 && stoi(id) < 200);
    J d = get(devices, id);
    if (action == "delete") {
      need(d);
      json_object_object_del(devices, id.c_str());
    } else if (action == "reset") {
      need(d);
      num(d, "rx", 0);
      num(d, "tx", 0);
      put(d, "top", obj());
      put(d, "previous", obj());
      put(d, "hours", obj());
    } else {
      string mode = s(r, "mode"), mac = s(r, "mac"), label = trim(s(r, "name"));
      need(match(mac, "([0-9a-f]{2}:){5}[0-9a-f]{2}") &&
           !(stoi(mac.substr(0, 2), nullptr, 16) & 1) &&
           mac != "00:00:00:00:00:00");
      need(label.size() <= 100 && !label.empty() &&
           match(mode, "vpn|direct|off|proxy"));
      need(mode != "proxy" || get(db, "proxy"), "ابتدا پراکسی را تنظیم کنید");
      need(!d || s(d, "mac") == mac, "این IP رزرو شده است");
      json_object_object_foreach(devices, k, v) {
        need(k == id || s(v, "mac") != mac, "این MAC قبلاً ثبت شده است");
      }
      if (!d) {
        need(json_object_object_length(devices) < 96);
        d = obj();
        put(devices, id, d);
        put(d, "hours", obj());
        setv(d, "mac", mac);
      }
      setv(d, "name", label);
      setv(d, "mode", mode);
      for (string key : {"cap", "speed", "until"}) {
        I x = n(r, key);
        need(x >= 0 && x <= (key == "speed"   ? 1000LL
                             : key == "until" ? 4102444800LL
                                              : 100000000000000LL));
        num(d, key, x);
      }
      if (get(r, "selfControl"))
        num(d, "selfControl", n(r, "selfControl") ? 1 : 0);
      else if (!get(d, "selfControl"))
        num(d, "selfControl", 1);
      if (J reqs = get(db, "requests"))
        json_object_object_del(reqs, mac.c_str());
    }
    hosts();
    rules();
    cmd({"systemctl", "kill", "-s", "HUP", "--kill-whom=main", "pi-gateway"});
  } else if (action == "dismissRequest") {
    string mac = s(r, "mac");
    need(match(mac, "([0-9a-f]{2}:){5}[0-9a-f]{2}"));
    if (J reqs = get(db, "requests"))
      json_object_object_del(reqs, mac.c_str());
  } else if (action == "import") {
    need(profile(id) && !fs::exists(pathFor(id)), "این شناسه قبلاً وجود دارد");
    string proto = s(r, "protocol");
    if (proto == "singbox") {
      string cfg = sanitizeSingbox(s(r, "config"));
      writef(home + id + ".json", cfg);
    } else {
      bool ov = proto == "ovpn";
      string cfg = sanitize(s(r, "config"), ov);
      writef(home + id + (ov ? ".ovpn" : ".conf"), cfg);
    }
    string label = trim(s(r, "label"));
    if (!label.empty() && label.size() <= 80) {
      J names = get(db, "profileNames");
      if (!names) {
        names = obj();
        put(db, "profileNames", names);
      }
      setv(names, id, label);
    }
  } else if (action == "select")
    selectVpn(id);
  else if (action == "removeProfile") {
    need(profile(id) && id != selected() && id != "az" && id != "de" &&
         id != "tr");
    need(fs::remove(pathFor(id)));
    if (J names = get(db, "profileNames"))
      json_object_object_del(names, id.c_str());
    if (J pings = get(db, "pings"))
      json_object_object_del(pings, id.c_str());
  } else if (action == "ping") {
    J pings = get(db, "pings");
    if (!pings) {
      pings = obj();
      put(db, "pings", pings);
    }
    I now = time(nullptr);
    auto record = [&](const string &key, I ms) {
      J p = obj();
      num(p, "ms", ms);
      num(p, "time", now);
      put(pings, key, p);
    };
    if (id == "_tunnel") {
      record("_tunnel", pingActiveTunnel());
    } else if (id == "_all") {
      record("_tunnel", pingActiveTunnel());
      for (auto &e : fs::directory_iterator(home)) {
        string pid = e.path().stem(), ext = e.path().extension();
        if (profile(pid) && (ext == ".conf" || ext == ".ovpn" || ext == ".json"))
          record(pid, pingProfile(pid));
      }
    } else {
      need(profile(id) && fs::exists(pathFor(id)));
      record(id, pingProfile(id));
    }
  } else if (action == "vpnSettings") {
    J vs = get(db, "vpnSettings");
    if (!vs) {
      vs = obj();
      put(db, "vpnSettings", vs);
    }
    bool autoDir = n(r, "autoDirect") != 0;
    num(vs, "autoDirect", autoDir ? 1 : 0);
    if (!autoDir && n(vs, "failoverActive")) {
      num(vs, "failoverActive", 0);
      rules();
    }
  } else if (action == "bypass") {
    J inDoms = get(r, "domains"), inIps = get(r, "ips");
    J doms = json_object_new_array(), ips = json_object_new_array();
    if (inDoms && json_object_is_type(inDoms, json_type_array)) {
      need(json_object_array_length(inDoms) <= 128);
      set<string> uniq;
      for (size_t i = 0; i < json_object_array_length(inDoms); ++i) {
        const char *raw = json_object_get_string(json_object_array_get_idx(inDoms, i));
        string d = raw ? trim(raw) : "";
        for (char &c : d)
          c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
        if (d.starts_with("."))
          d = d.substr(1);
        need(match(d, "[a-z0-9]([a-z0-9.-]{0,118}[a-z0-9])?"), "دامنه نامعتبر است");
        if (uniq.insert(d).second)
          json_object_array_add(doms, json_object_new_string(d.c_str()));
      }
    }
    if (inIps && json_object_is_type(inIps, json_type_array)) {
      need(json_object_array_length(inIps) <= 128);
      set<string> uniq;
      for (size_t i = 0; i < json_object_array_length(inIps); ++i) {
        const char *raw = json_object_get_string(json_object_array_get_idx(inIps, i));
        string ipStr = raw ? trim(raw) : "";
        need(validCidr(ipStr), "آدرس IP یا CIDR نامعتبر است");
        if (uniq.insert(ipStr).second)
          json_object_array_add(ips, json_object_new_string(ipStr.c_str()));
      }
    }
    J bp = obj();
    put(bp, "domains", doms);
    put(bp, "ips", ips);
    put(db, "bypass", bp);
    writeBypassDomains();
    rules();
    cmd({"systemctl", "restart", "pi-gateway"}, false);
  } else if (action == "saveSub") {
    need(profile(id), "شناسه اشتراک نامعتبر است");
    string name = trim(s(r, "name")), url = trim(s(r, "url"));
    need(!name.empty() && name.size() <= 80 &&
         (url.starts_with("https://") || url.starts_with("http://")) &&
         url.size() <= 1024);
    J subs = get(db, "subscriptions");
    if (!subs) {
      subs = obj();
      put(db, "subscriptions", subs);
    }
    J sub = obj();
    setv(sub, "name", name);
    setv(sub, "url", url);
    num(sub, "upload", max<I>(0, n(r, "upload")));
    num(sub, "download", max<I>(0, n(r, "download")));
    num(sub, "total", max<I>(0, n(r, "total")));
    num(sub, "expire", max<I>(0, n(r, "expire")));
    num(sub, "count", max<I>(0, n(r, "count")));
    num(sub, "updated", time(nullptr));
    put(subs, id, sub);
  } else if (action == "deleteSub") {
    need(profile(id));
    if (J subs = get(db, "subscriptions"))
      json_object_object_del(subs, id.c_str());
  } else if (action == "sys") {
    string sub = s(r, "cmd");
    need(sub == "reboot" || sub == "poweroff" || sub == "restartGateway" ||
         sub == "restartPanel");
    if (sub == "restartGateway") {
      cmd({"systemctl", "restart", "pi-gateway"});
    } else {
      pid_t p = fork();
      if (p == 0) {
        sleep(1);
        if (sub == "reboot")
          execlp("systemctl", "systemctl", "reboot", nullptr);
        else if (sub == "poweroff")
          execlp("systemctl", "systemctl", "poweroff", nullptr);
        else
          execlp("systemctl", "systemctl", "restart", "pi-panel", nullptr);
        _exit(0);
      }
    }
  } else if (action == "wifi")
    wifi(r);
  else if (action == "proxy")
    proxy(r);
  else
    throw Error("درخواست ناشناخته");
  J l = get(db, "events");
  J e = obj();
  setv(e, "action", action + " " + (id.size() < 20 ? id : ""));
  num(e, "time", time(nullptr));
  json_object_array_add(l, e);
  if (json_object_array_length(l) > 100)
    json_object_array_del_idx(l, 0, 1);
  save();
}
J state() {
  J data = parse(dump(db));
  json_object_object_foreach(get(data, "devices"), idx, d) {
    (void)idx;
    J prev = get(d, "previous"), top = get(d, "top");
    if (!prev || !top)
      continue;
    json_object_object_foreach(prev, addr, v) {
      num(top, addr, n(top, addr) + json_object_get_int64(v));
    }
    json_object_object_del(d, "previous");
  }
  string active = selected();
  setv(data, "selected", active);
  J profiles = obj();
  put(data, "profiles", profiles);
  for (auto &e : fs::directory_iterator(home)) {
    string id = e.path().stem(), ext = e.path().extension();
    if (profile(id) && (ext == ".conf" || ext == ".ovpn" || ext == ".json"))
      setv(profiles, id,
           ext == ".conf"   ? "WireGuard"
           : ext == ".ovpn" ? "OpenVPN"
                            : singboxProto(id));
  }
  string adminUser;
  {
    ifstream cred(dir + "credentials");
    cred >> adminUser;
  }
  if (!adminUser.empty())
    setv(data, "account", adminUser);
  J leases = obj();
  put(data, "leases", leases);
  istringstream dhcp(readf("/run/pi-gateway.leases"));
  string expires, mac, addr, name, cid;
  while (dhcp >> expires >> mac >> addr >> name >> cid) {
    J l = obj();
    setv(l, "ip", addr);
    setv(l, "name", name == "*" ? "" : name);
    put(leases, mac, l);
  }
  istringstream lines(cmd({"iw", "dev", "wlan0", "station", "dump"}, false));
  string line;
  J last = nullptr;
  while (getline(lines, line)) {
    line = trim(line);
    if (line.starts_with("Station ")) {
      string m = line.substr(8, 17);
      last = get(leases, m);
      if (!last) {
        last = obj();
        put(leases, m, last);
      }
      num(last, "online", 1);
    } else if (last && line.starts_with("signal:"))
      num(last, "signal", atoi(line.c_str() + 7));
  }
  setv(data, "ssid", nm("802-11-wireless.ssid"));
  setv(data, "band", nm("802-11-wireless.band"));
  num(data, "wan", trim(readf("/sys/class/net/eth0/carrier")) == "1");
  num(data, "ap", trim(readf("/sys/class/net/wlan0/operstate")) == "up");
  num(data, "proxyUp",
      cmd({"systemctl", "is-active", "pi-upstream"}, false) == "active");
  string hand = cmd({"wg", "show", "piwg", "latest-handshakes"}, false);
  num(data, "handshake",
      hand.find('\t') == string::npos
          ? 0
          : atoll(hand.substr(hand.find('\t') + 1).c_str()));
  num(data, "route",
      cmd({"ip", "route", "show", "table", "10771"}, false).find("piwg") !=
          string::npos);
  num(data, "time", time(nullptr));
  // Raspberry Pi system telemetry
  J sys = obj();
  {
    static I prevTotal = 0, prevIdle = 0;
    istringstream st(readf("/proc/stat"));
    string cpu;
    I u = 0, ni = 0, sy = 0, idl = 0, iow = 0, irq = 0, sirq = 0, steal = 0;
    if (st >> cpu >> u >> ni >> sy >> idl >> iow >> irq >> sirq >> steal) {
      I idleAll = idl + iow;
      I totalAll = u + ni + sy + idleAll + irq + sirq + steal;
      I dTot = totalAll - prevTotal, dIdle = idleAll - prevIdle;
      I pct = (prevTotal > 0 && dTot > 0)
                  ? max<I>(0, min<I>(100, (dTot - dIdle) * 100 / dTot))
                  : 0;
      prevTotal = totalAll;
      prevIdle = idleAll;
      num(sys, "cpu", pct);
    }
    string tempRaw = trim(readf("/sys/class/thermal/thermal_zone0/temp"));
    num(sys, "temp", tempRaw.empty() ? 0 : atoll(tempRaw.c_str()) / 100);
    I memTot = 0, memAvail = 0;
    istringstream mi(readf("/proc/meminfo"));
    string k;
    I val = 0;
    string unit;
    while (mi >> k >> val >> unit) {
      if (k == "MemTotal:")
        memTot = val * 1024;
      else if (k == "MemAvailable:")
        memAvail = val * 1024;
    }
    num(sys, "memTotal", memTot);
    num(sys, "memUsed", max<I>(0, memTot - memAvail));
    struct statvfs fsinfo {};
    if (statvfs("/", &fsinfo) == 0) {
      I dTot = static_cast<I>(fsinfo.f_blocks) * fsinfo.f_frsize;
      I dFree = static_cast<I>(fsinfo.f_bavail) * fsinfo.f_frsize;
      num(sys, "diskTotal", dTot);
      num(sys, "diskUsed", max<I>(0, dTot - dFree));
    }
    istringstream up(readf("/proc/uptime"));
    double upSec = 0;
    up >> upSec;
    num(sys, "uptime", static_cast<I>(upSec));
    istringstream la(readf("/proc/loadavg"));
    string l1, l5, l15;
    if (la >> l1 >> l5 >> l15)
      setv(sys, "load", l1 + " " + l5 + " " + l15);
    setv(sys, "host", trim(readf("/etc/hostname")));
    string model = readf("/proc/device-tree/model");
    model.erase(remove(model.begin(), model.end(), '\0'), model.end());
    setv(sys, "model", trim(model));
    num(sys, "gwUp",
        cmd({"systemctl", "is-active", "pi-gateway"}, false) == "active");
    num(sys, "guardUp",
        cmd({"systemctl", "is-active", "pi-guard"}, false) == "active");
  }
  put(data, "sys", sys);
  return data;
}
#include "web.inc"
