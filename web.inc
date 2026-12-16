#include <fcntl.h>
int channel;

map<string, pair<string, string>> assets;
bool sendmsg1(int fd, const string &t) {
  uint32_t len = t.size();
  if (write(fd, &len, 4) != 4)
    return false;
  size_t pos = 0;
  while (pos < len) {
    auto z = write(fd, t.data() + pos, len - pos);
    if (z <= 0)
      return false;
    pos += z;
  }
  return true;
}
string recvmsg1(int fd) {
  uint32_t len = 0;
  if (recv(fd, &len, 4, MSG_WAITALL) != 4 || len > 4000000)
    return "";
  string data(len, ' ');
  if (recv(fd, data.data(), len, MSG_WAITALL) != len)
    return "";
  return data;
}
#include "http.inc"
int main(int argc, char **argv) {
  umask(0077);
  signal(SIGPIPE, SIG_IGN);
  if (argc == 2 && string(argv[1]) == "check") {
    string contents = readf("/dev/stdin");
    try {
      sanitize(contents, contents.find("[Interface]") == string::npos);
      return 0;
    } catch (...) {
      return 1;
    }
  }
  if (argc == 3 && string(argv[1]) == "set-admin") {
    setAdmin(argv[2]);
    return 0;
  }
  fs::create_directories(live);
  if (!fs::exists(dir + "db.json"))
    writef(dir + "db.json", R"({"devices":{},"events":[],"requests":{}})");
  db = parse(readf(dir + "db.json"));
  devices = get(db, "devices");
  need(devices);
  if (!get(db, "requests"))
    put(db, "requests", obj());
  if (!get(db, "vpnSettings")) {
    J vs = obj();
    num(vs, "autoDirect", 1);
    num(vs, "failoverActive", 0);
    put(db, "vpnSettings", vs);
  }
  if (!get(db, "bypass")) {
    J bp = obj();
    J doms = json_object_new_array();
    json_object_array_add(doms, json_object_new_string("ir"));
    put(bp, "domains", doms);
    put(bp, "ips", json_object_new_array());
    put(db, "bypass", bp);
  }
  if (!get(db, "subscriptions"))
    put(db, "subscriptions", obj());
  if (!get(db, "profileNames"))
    put(db, "profileNames", obj());
  if (!get(db, "pings"))
    put(db, "pings", obj());
  if (argc == 2 && string(argv[1]) == "init") {
    hosts();
    writeBypassDomains();
    rules();
    save();
    return 0;
  }
  int fds[2];
  need(!socketpair(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0, fds));
  pid_t child = fork();
  need(child >= 0);
  if (!child) {
    close(fds[0]);
    serve(fds[1]);
    return 1;
  }
  close(fds[1]);
  signal(SIGTERM, stop);
  signal(SIGINT, stop);
  int fd = fds[0];
  pollfd poller = {fd, POLLIN, 0};
  I last = 0, lastHealth = 0;
  int failStreak = 0;
  string cache;
  I cached = 0;
  while (running) {
    int ready = poll(&poller, 1, 2000);
    if (ready < 0)
      continue;
    bool request = ready > 0;
    try {
      I now = time(nullptr);
      if (now - last >= 60) {
        update();
        save();
        last = now;
      }
      if (!request && now - lastHealth >= 25) {
        lastHealth = now;
        J vs = get(db, "vpnSettings");
        if (vs && n(vs, "autoDirect") &&
            trim(readf("/sys/class/net/eth0/carrier")) == "1") {
          I ms = pingActiveTunnel();
          J pings = get(db, "pings");
          if (pings) {
            J p = obj();
            num(p, "ms", ms);
            num(p, "time", now);
            put(pings, "_tunnel", p);
          }
          if (ms < 0) {
            failStreak++;
            if (failStreak >= 2 && !n(vs, "failoverActive")) {
              num(vs, "failoverActive", 1);
              rules();
              J l = get(db, "events"), e = obj();
              setv(e, "action", "failover direct");
              num(e, "time", now);
              json_object_array_add(l, e);
              if (json_object_array_length(l) > 100)
                json_object_array_del_idx(l, 0, 1);
              save();
              cached = 0;
            }
          } else {
            failStreak = 0;
            if (n(vs, "failoverActive")) {
              num(vs, "failoverActive", 0);
              rules();
              J l = get(db, "events"), e = obj();
              setv(e, "action", "failover restored");
              num(e, "time", now);
              json_object_array_add(l, e);
              if (json_object_array_length(l) > 100)
                json_object_array_del_idx(l, 0, 1);
              save();
              cached = 0;
            }
          }
        }
      }
      if (!request)
        continue;
      string raw = recvmsg1(fd);
      if (raw.empty())
        break;
      Doc r(parse(raw));
      string op = s(r, "op");
      if (op == "fetchSub") {
        if (!sendmsg1(fd, fetchSubscription(s(r, "url"))))
          break;
        continue;
      }
      if (op == "control") {
        string peer = s(r, "peer");
        need(v4(peer) && peer.starts_with("192.168.77.") &&
             peer != "192.168.77.1");
        string mac = wlanMac(peer);
        need(!mac.empty(), "هویت دستگاه روی وای‌فای شناسایی نشد");
        J dev = nullptr;
        string devId;
        json_object_object_foreach(devices, k, v) {
          if (s(v, "mac") == mac) {
            dev = v;
            devId = k;
            break;
          }
        }
        need(dev, "دستگاه شما هنوز تأیید نشده است");
        need(!get(dev, "selfControl") || n(dev, "selfControl") != 0,
             "تغییر تنظیمات برای این دستگاه توسط مدیر غیرفعال است");
        I used = n(dev, "rx") + n(dev, "tx"), cap = n(dev, "cap");
        need(!(cap && used >= cap), "حجم شما به پایان رسیده است");
        need(!(n(dev, "until") && time(nullptr) >= n(dev, "until")),
             "مهلت دسترسی شما به پایان رسیده است");
        string act = s(r, "action");
        if (act == "mode") {
          string mode = s(r, "mode");
          need(match(mode, "vpn|direct|off|proxy"));
          need(mode != "proxy" || get(db, "proxy"), "پراکسی تنظیم نشده است");
          update();
          setv(dev, "mode", mode);
          rules();
          save();
        } else if (act == "selectVpn") {
          string pid = s(r, "id");
          selectVpn(pid);
          save();
        } else if (act == "ping") {
          string pid = s(r, "id");
          J pings = get(db, "pings");
          if (!pings) {
            pings = obj();
            put(db, "pings", pings);
          }
          I nowTs = time(nullptr);
          auto rec = [&](const string &k2, I ms) {
            J p = obj();
            num(p, "ms", ms);
            num(p, "time", nowTs);
            put(pings, k2, p);
          };
          if (pid == "_tunnel")
            rec("_tunnel", pingActiveTunnel());
          else if (pid == "_all") {
            rec("_tunnel", pingActiveTunnel());
            for (auto &e : fs::directory_iterator(home)) {
              string k2 = e.path().stem(), ext = e.path().extension();
              if (profile(k2) &&
                  (ext == ".conf" || ext == ".ovpn" || ext == ".json"))
                rec(k2, pingProfile(k2));
            }
          } else {
            need(profile(pid) && fs::exists(pathFor(pid)));
            rec(pid, pingProfile(pid));
          }
          save();
        } else {
          throw Error("درخواست نامعتبر");
        }
        cached = 0;
        Doc data(state());
        cache = dump(data);
        cached = time(nullptr);
        Doc snap(parse(cache));
        if (!sendmsg1(fd, personal(snap, peer, mac)))
          break;
        continue;
      }
      if (op == "request") {
        string peer = s(r, "peer");
        need(v4(peer) && peer.starts_with("192.168.77.") &&
             peer != "192.168.77.1");
        string mac = wlanMac(peer);
        need(!mac.empty(), "هویت دستگاه روی وای‌فای شناسایی نشد");
        auto clean = [](string v, size_t maxLen) {
          v = trim(v);
          string out;
          for (unsigned char ch : v)
            if (ch >= 32 && ch != 127)
              out.push_back(static_cast<char>(ch));
          if (out.size() > maxLen)
            out.resize(maxLen);
          return trim(out);
        };
        string name = clean(s(r, "name"), 60);
        string note = clean(s(r, "note"), 140);
        need(!name.empty(), "لطفاً نام خود یا دستگاه را وارد کنید");
        J reqs = get(db, "requests");
        if (!reqs) {
          reqs = obj();
          put(db, "requests", reqs);
        }
        J existing = get(reqs, mac);
        I now = time(nullptr);
        if (existing && now - n(existing, "time") < 5)
          throw Error("چند لحظه صبر کنید و دوباره تلاش کنید");
        if (!existing && json_object_object_length(reqs) >= 64)
          throw Error("صف درخواست‌ها پر است. با مدیر تماس بگیرید");
        J entry = obj();
        setv(entry, "name", name);
        setv(entry, "note", note);
        setv(entry, "ip", peer);
        num(entry, "time", now);
        put(reqs, mac, entry);
        save();
        cached = 0;
        Doc data(state());
        cache = dump(data);
        cached = time(nullptr);
        Doc snap(parse(cache));
        if (!sendmsg1(fd, personal(snap, peer, mac)))
          break;
        continue;
      }
      if (op != "state" && op != "self") {
        update();
        string prev = dump(db);
        bool touchedFirewall =
            (op == "device" || op == "delete" || op == "reset");
        try {
          change(r);
        } catch (...) {
          json_object_put(db);
          db = parse(prev);
          devices = get(db, "devices");
          if (touchedFirewall) {
            hosts();
            rules();
          }
          throw;
        }
        cached = 0;
      }
      if (time(nullptr) - cached >= 3) {
        update();
        Doc data(state());
        cache = dump(data);
        cached = time(nullptr);
      }
      if (op == "self") {
        string peer = s(r, "peer");
        need(v4(peer) && peer.starts_with("192.168.77."));
        Doc snap(parse(cache));
        if (!sendmsg1(fd, personal(snap, peer, wlanMac(peer))))
          break;
        continue;
      }
      if (!sendmsg1(fd, cache))
        break;
    } catch (exception &e) {
      cerr << e.what() << endl;
      if (request) {
        Doc err(obj());
        setv(err, "error", e.what());
        sendmsg1(fd, dump(err));
      }
    }
  }
  try {
    update();
    save();
  } catch (...) {
  }
  kill(child, SIGTERM);
  return running ? 1 : 0;
}
