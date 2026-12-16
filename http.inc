#include <openssl/evp.h>
#include <openssl/rand.h>
mutex ipc;
struct Listener {
  int fd;
  bool admin, captive;
};
string account, salt, digest;
map<string, time_t> sessions;
map<string, deque<time_t>> failures;
string randomHex() {
  unsigned char bytes[32];
  need(RAND_bytes(bytes, sizeof bytes) == 1);
  string result;
  for (auto v : bytes) {
    result += "0123456789abcdef"[v >> 4];
    result += "0123456789abcdef"[v & 15];
  }
  return result;
}
string derive(string pass, string nonce) {
  unsigned char bytes[32];
  need(PKCS5_PBKDF2_HMAC(pass.data(), pass.size(),
                         (unsigned char *)nonce.data(), nonce.size(), 600000,
                         EVP_sha256(), sizeof bytes, bytes));
  OPENSSL_cleanse(pass.data(), pass.size());
  string result;
  for (auto v : bytes) {
    result += "0123456789abcdef"[v >> 4];
    result += "0123456789abcdef"[v & 15];
  }
  return result;
}
void setAdmin(string user) {
  need(geteuid() == 0 && match(user, "[a-zA-Z0-9._-]{1,48}"));
  string pass;
  getline(cin, pass);
  need(pass.size() >= 10 && pass.size() <= 256);
  string nonce = randomHex();
  writef(dir + "credentials",
         user + "\n" + nonce + "\n" + derive(pass, nonce) + "\n");
  OPENSSL_cleanse(pass.data(), pass.size());
}
int listenAt(string ip, unsigned port) {
  int fd = socket(AF_INET, SOCK_STREAM | SOCK_CLOEXEC, 0), one = 1;
  need(fd >= 0);
  sockaddr_in a{};
  a.sin_family = AF_INET;
  a.sin_port = htons(port);
  need(inet_pton(AF_INET, ip.c_str(), &a.sin_addr) == 1);
  need(!setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &one, sizeof one));
  need(!setsockopt(fd, IPPROTO_IP, IP_FREEBIND, &one, sizeof one));
  need(!bind(fd, (sockaddr *)&a, sizeof a) && !listen(fd, 32),
       "listener unavailable");
  return fd;
}
struct Req {
  string data;
};
void finish(void *, MHD_Connection *, void **ctx, MHD_RequestTerminationCode) {
  delete static_cast<Req *>(*ctx);
  *ctx = nullptr;
}
string client(MHD_Connection *c) {
  auto conn = MHD_get_connection_info(c, MHD_CONNECTION_INFO_CLIENT_ADDRESS);
  if (!conn || conn->client_addr->sa_family != AF_INET)
    return "";
  char ip[INET_ADDRSTRLEN];
  return inet_ntop(AF_INET, &((sockaddr_in *)conn->client_addr)->sin_addr, ip,
                   sizeof ip)
             ? ip
             : "";
}
MHD_Result web(void *ctx0, MHD_Connection *c, const char *url,
               const char *method, const char *, const char *data, size_t *len,
               void **ctx) {
  if (!*ctx) {
    *ctx = new Req;
    return MHD_YES;
  }
  auto &site = *static_cast<Listener *>(ctx0);
  string cookie;
  auto reply = [&](int code, const string &body,
                   const string &mime = "application/json") {
    auto res = MHD_create_response_from_buffer(body.size(), (void *)body.data(),
                                               MHD_RESPMEM_MUST_COPY);
    MHD_add_response_header(res, "Content-Type", mime.c_str());
    MHD_add_response_header(res, "Cache-Control", "no-store");
    MHD_add_response_header(res, "Referrer-Policy", "no-referrer");
    MHD_add_response_header(res, "X-Content-Type-Options", "nosniff");
    MHD_add_response_header(
        res, "Content-Security-Policy",
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors "
        "'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    if (!cookie.empty())
      MHD_add_response_header(res, "Set-Cookie", cookie.c_str());
    auto ret = MHD_queue_response(c, code, res);
    MHD_destroy_response(res);
    return ret;
  };
  auto &body = static_cast<Req *>(*ctx)->data;
  if (*len) {
    if (body.size() + *len > 80000)
      return MHD_NO;
    body.append(data, *len);
    *len = 0;
    return MHD_YES;
  }
  string peer = client(c), path = url;
  const char *host = MHD_lookup_connection_value(c, MHD_HEADER_KIND, "Host");
  auto validAdminHost = [](const char *h) {
    if (!h)
      return false;
    string s(h);
    auto col = s.rfind(':');
    if (col == string::npos || s.substr(col + 1) != "8443")
      return false;
    string ipPart = s.substr(0, col);
    in_addr addr{};
    if (inet_pton(AF_INET, ipPart.c_str(), &addr) != 1)
      return false;
    uint32_t x = ntohl(addr.s_addr);
    return (x >> 24) == 10 || (x >> 24) == 127 ||
           ((x >> 20) == 0xac1) || ((x >> 16) == 0xc0a8);
  };
  if (site.captive) {
    if (!host || (host != "192.168.77.1"s && host != "192.168.77.1:80"s)) {
      string html =
          "<!doctype html><meta http-equiv=\"refresh\" "
          "content=\"0;url=http://192.168.77.1/\"><a "
          "href=\"http://192.168.77.1/\">Pi Gateway</a>";
      auto res = MHD_create_response_from_buffer(
          html.size(), (void *)html.data(), MHD_RESPMEM_MUST_COPY);
      MHD_add_response_header(res, "Content-Type", "text/html; charset=utf-8");
      MHD_add_response_header(res, "Cache-Control", "no-store");
      MHD_add_response_header(res, "Location", "http://192.168.77.1/");
      auto ret = MHD_queue_response(c, 302, res);
      MHD_destroy_response(res);
      return ret;
    }
  } else if (!host ||
             !(site.admin ? validAdminHost(host)
                          : (host == "192.168.77.1"s ||
                             host == "192.168.77.1:443"s))) {
    return reply(403, "{}");
  }
  if (method == "GET"s || method == "HEAD"s) {
    if (path == "/")
      path = site.admin ? "/admin.html" : "/portal.html";
    if (path != "/ui.css" && path != "/AradVF.woff2" &&
        path != (site.admin ? "/admin.html" : "/portal.html") &&
        path != (site.admin ? "/admin.js" : "/portal.js"))
      return reply(404, "{}");
    auto it = assets.find(path);
    if (it == assets.end())
      return reply(404, "{}");
    return reply(200, it->second.first, it->second.second);
  }
  if (method != "POST"s)
    return reply(405, "{}");
  auto header = MHD_lookup_connection_value(c, MHD_HEADER_KIND, "X-Pi");
  if (!header || string(header) != "1")
    return reply(403, "{}");
  if (!site.admin) {
    if (path != "/me" && path != "/request" && path != "/control")
      return reply(404, "{}");
    if (!peer.starts_with("192.168.77.") || peer == "192.168.77.1")
      return reply(403, "{}");
    // No client-provided selector is ever forwarded to the privileged worker.
    Doc r(obj());
    if (path == "/request") {
      if (body.size() > 1024)
        return reply(400, "{}");
      try {
        Doc in(parse(body));
        setv(r, "op", "request");
        setv(r, "peer", peer);
        setv(r, "name", s(in, "name"));
        setv(r, "note", s(in, "note"));
      } catch (...) {
        return reply(400, "{}");
      }
    } else if (path == "/control") {
      if (body.size() > 512)
        return reply(400, "{}");
      try {
        Doc in(parse(body));
        setv(r, "op", "control");
        setv(r, "peer", peer);
        setv(r, "action", s(in, "action"));
        setv(r, "mode", s(in, "mode"));
        setv(r, "id", s(in, "id"));
      } catch (...) {
        return reply(400, "{}");
      }
    } else {
      setv(r, "op", "self");
      setv(r, "peer", peer);
    }
    body = dump(r);
  } else {
    auto now = time(nullptr);
    erase_if(sessions, [&](auto &kv) { return kv.second <= now; });
    const char *value =
        MHD_lookup_connection_value(c, MHD_COOKIE_KIND, "__Host-pi");
    string sid = value ? value : "";
    if (path == "/login") {
      auto &tries = failures[peer];
      while (!tries.empty() && tries.front() <= now - 60)
        tries.pop_front();
      if (tries.size() >= 6)
        return reply(429, "{}");
      if (body.size() > 1536)
        return reply(400, "{}");
      try {
        Doc r(parse(body));
        string hash = derive(s(r, "password"), salt);
        if (s(r, "user") != account ||
            CRYPTO_memcmp(hash.data(), digest.data(), 64) != 0) {
          tries.push_back(now);
          return reply(401, "{}");
        }
        failures.erase(peer);
        sessions.erase(sid);
        if (sessions.size() >= 32) {
          auto oldest = min_element(
              sessions.begin(), sessions.end(),
              [](const auto &a, const auto &b) { return a.second < b.second; });
          sessions.erase(oldest);
        }
        string key = randomHex();
        sessions[key] = now + 28800;
        cookie =
            "__Host-pi=" + key + "; Path=/; Secure; HttpOnly; SameSite=Strict";
        return reply(200, "{}");
      } catch (...) {
        return reply(400, "{}");
      }
    }
    if (path == "/logout") {
      sessions.erase(sid);
      cookie =
          "__Host-pi=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0";
      return reply(200, "{}");
    }
    if (path != "/api")
      return reply(404, "{}");
    if (!sessions.count(sid))
      return reply(401, "{}");
    if (body.empty())
      return reply(400, "{}");
  }
  lock_guard<mutex> lk(ipc);
  if (!sendmsg1(channel, body))
    return MHD_NO;
  auto response = recvmsg1(channel);
  return reply(response.empty() ? 500 : 200,
               response.empty() ? "{}" : response);
}
volatile sig_atomic_t running = 1;
void stop(int) { running = 0; }
#define EMBED_ASSET(sym, file)                                                 \
  asm(".section .rodata\n"                                                     \
      ".balign 8\n"                                                            \
      ".global " #sym "_start\n" #sym "_start:\n"                              \
      ".incbin \"" file "\"\n"                                                 \
      ".global " #sym "_end\n" #sym "_end:\n"                                  \
      ".previous\n");                                                          \
  extern "C" const char sym##_start[], sym##_end[];

EMBED_ASSET(asset_portal_html, "www/portal.html")
EMBED_ASSET(asset_admin_html, "www/admin.html")
EMBED_ASSET(asset_portal_js, "www/portal.js")
EMBED_ASSET(asset_admin_js, "www/admin.js")
EMBED_ASSET(asset_ui_css, "www/ui.css")
EMBED_ASSET(asset_font_woff2, "www/AradVF.woff2")

void serve(int fd) {
  channel = fd;
  prctl(PR_SET_PDEATHSIG, SIGTERM);
  string cert = readf(dir + "cert.pem"), key = readf(dir + "key.pem");
  ifstream auth(dir + "credentials");
  auth >> account >> salt >> digest;
  auth.close();
  need(!account.empty() && salt.size() == 64 && digest.size() == 64);
  Listener sites[] = {{listenAt("192.168.77.1", 443), false, false},
                      {listenAt("192.168.77.1", 80), false, true},
                      {listenAt("0.0.0.0", 8443), true, false}};
  auto user = getpwnam("nobody");
  need(user && setgroups(0, nullptr) == 0 && setgid(user->pw_gid) == 0 &&
       setuid(user->pw_uid) == 0);
  auto bindAsset = [](const string &path, const string &mime,
                      const char *start, const char *end) {
    string body(start, end);
    need(!body.empty());
    assets[path] = {move(body), mime};
  };
  bindAsset("/portal.html", "text/html; charset=utf-8",
            asset_portal_html_start, asset_portal_html_end);
  bindAsset("/admin.html", "text/html; charset=utf-8", asset_admin_html_start,
            asset_admin_html_end);
  bindAsset("/portal.js", "application/javascript", asset_portal_js_start,
            asset_portal_js_end);
  bindAsset("/admin.js", "application/javascript", asset_admin_js_start,
            asset_admin_js_end);
  bindAsset("/ui.css", "text/css", asset_ui_css_start, asset_ui_css_end);
  bindAsset("/AradVF.woff2", "font/woff2", asset_font_woff2_start,
            asset_font_woff2_end);
  for (auto &site : sites) {
    unsigned flags =
        MHD_USE_INTERNAL_POLLING_THREAD | (site.captive ? 0 : MHD_USE_TLS);
    MHD_Daemon *daemon =
        site.captive
            ? MHD_start_daemon(flags, 0, nullptr, nullptr, web, &site,
                               MHD_OPTION_LISTEN_SOCKET, site.fd,
                               MHD_OPTION_CONNECTION_LIMIT, 32u,
                               MHD_OPTION_PER_IP_CONNECTION_LIMIT, 8u,
                               MHD_OPTION_CONNECTION_TIMEOUT, 15u,
                               MHD_OPTION_NOTIFY_COMPLETED, finish, nullptr,
                               MHD_OPTION_END)
            : MHD_start_daemon(
                  flags, 0, nullptr, nullptr, web, &site,
                  MHD_OPTION_LISTEN_SOCKET, site.fd, MHD_OPTION_HTTPS_MEM_KEY,
                  key.c_str(), MHD_OPTION_HTTPS_MEM_CERT, cert.c_str(),
                  MHD_OPTION_CONNECTION_LIMIT, 32u,
                  MHD_OPTION_PER_IP_CONNECTION_LIMIT, 8u,
                  MHD_OPTION_CONNECTION_TIMEOUT, 15u,
                  MHD_OPTION_NOTIFY_COMPLETED, finish, nullptr, MHD_OPTION_END);
    need(daemon, "web listener failed");
  }
  for (;;)
    pause();
}
string wlanMac(string address) {
  istringstream arp(readf("/proc/net/arp"));
  string ipaddr, type, flags, mac, mask, dev;
  string header;
  getline(arp, header);
  while (arp >> ipaddr >> type >> flags >> mac >> mask >> dev)
    if (ipaddr == address && dev == "wlan0" && flags == "0x2" &&
        mac != "00:00:00:00:00:00")
      return mac;
  return "";
}
string personal(J snapshot, string peer, string mac) {
  Doc response(obj());
  setv(response, "ip", peer);
  num(response, "time", n(snapshot, "time"));
  setv(response, "ssid", s(snapshot, "ssid"));
  setv(response, "band", s(snapshot, "band"));
  num(response, "wan", n(snapshot, "wan"));
  J devs = get(snapshot, "devices");
  string lastOctet = peer.substr(peer.rfind('.') + 1);
  J d = get(devs, lastOctet);
  if (!d && atoi(lastOctet.c_str()) >= 200 && !mac.empty() && devs) {
    json_object_object_foreach(devs, k, v) {
      (void)k;
      if (s(v, "mac") == mac) {
        d = v;
        break;
      }
    }
  }
  if (d && !mac.empty() && mac == s(d, "mac")) {
    for (auto k : {"name", "mode", "rx", "tx", "cap", "speed", "until", "hours",
                   "exhausted"})
      if (auto val = get(d, k))
        put(response, k, json_object_get(val));
    auto mode = s(d, "mode");
    bool failover = false;
    if (J vs = get(snapshot, "vpnSettings"))
      failover = n(vs, "failoverActive") != 0;
    num(response, "failover", failover ? 1 : 0);
    num(response, "ready",
        n(snapshot, "wan") &&
            (mode == "direct" || (mode == "vpn" && failover) ||
             (mode == "proxy" && n(snapshot, "proxyUp")) ||
             (mode == "vpn" && n(snapshot, "route") &&
              (s(get(snapshot, "profiles"), s(snapshot, "selected")) !=
                   "WireGuard" ||
               (n(snapshot, "handshake") > 0 &&
                n(snapshot, "time") - n(snapshot, "handshake") < 190)))));
    bool canControl = !get(d, "selfControl") || n(d, "selfControl") != 0;
    num(response, "selfControl", canControl ? 1 : 0);
    if (canControl) {
      num(response, "hasProxy", get(snapshot, "proxy") ? 1 : 0);
      setv(response, "selectedVpn", s(snapshot, "selected"));
      J vpns = json_object_new_array();
      J profs = get(snapshot, "profiles"),
        pnames = get(snapshot, "profileNames"),
        pings = get(snapshot, "pings");
      if (profs) {
        json_object_object_foreach(profs, pid, pval) {
          J item = obj();
          setv(item, "id", pid);
          setv(item, "proto", json_object_get_string(pval) ? json_object_get_string(pval) : "");
          string label = pnames ? s(pnames, pid) : "";
          if (!label.empty())
            setv(item, "name", label);
          if (pings) {
            if (J pi = get(pings, pid))
              num(item, "ping", n(pi, "ms"));
          }
          json_object_array_add(vpns, item);
        }
      }
      put(response, "vpnList", vpns);
      if (pings) {
        if (J tp = get(pings, "_tunnel"))
          num(response, "tunnelPing", n(tp, "ms"));
      }
    }
  } else
    setv(response, "mode", "pending");
  if (!mac.empty()) {
    if (J reqs = get(snapshot, "requests")) {
      if (J req = get(reqs, mac)) {
        num(response, "requested", 1);
        setv(response, "requestName", s(req, "name"));
        setv(response, "requestNote", s(req, "note"));
        num(response, "requestTime", n(req, "time"));
      }
    }
  }
  return dump(response);
}
