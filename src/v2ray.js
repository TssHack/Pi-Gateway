function decodeBase64(str) {
  const clean = str.trim().replace(/-/g, "+").replace(/_/g, "/");
  const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
  const binary = atob(clean + pad);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function buildTransport(params, type) {
  const net = (type || params.get("type") || "tcp").toLowerCase();
  if (net === "ws" || net === "websocket") {
    const t = { type: "ws", path: params.get("path") || "/" };
    const host = params.get("host");
    if (host) t.headers = { Host: host };
    return t;
  }
  if (net === "grpc") {
    return {
      type: "grpc",
      service_name: params.get("serviceName") || params.get("path") || "",
    };
  }
  if (net === "httpupgrade") {
    const t = { type: "httpupgrade", path: params.get("path") || "/" };
    const host = params.get("host");
    if (host) t.host = host;
    return t;
  }
  if (net === "http" || net === "h2") {
    const t = { type: "http", path: params.get("path") || "/" };
    const host = params.get("host");
    if (host) t.host = host.split(",").map((s) => s.trim()).filter(Boolean);
    return t;
  }
  return null;
}

function buildTls(params, fallbackServer, forceTls = false) {
  const security = (params.get("security") || "").toLowerCase();
  if (!forceTls && security !== "tls" && security !== "reality") return null;
  const tls = {
    enabled: true,
    server_name: params.get("sni") || params.get("peer") || fallbackServer,
  };
  const insecure =
    params.get("allowInsecure") === "1" ||
    params.get("insecure") === "1" ||
    params.get("allow_insecure") === "1";
  if (insecure) tls.insecure = true;
  const alpn = params.get("alpn");
  if (alpn) tls.alpn = alpn.split(",").map((s) => s.trim()).filter(Boolean);
  const fp = params.get("fp");
  if (fp) tls.utls = { enabled: true, fingerprint: fp };
  if (security === "reality") {
    const pbk = params.get("pbk") || "";
    if (!pbk) throw new Error("کلید عمومی Reality (pbk) در لینک وجود ندارد.");
    tls.reality = {
      enabled: true,
      public_key: pbk,
      short_id: params.get("sid") || "",
    };
    if (!tls.utls) tls.utls = { enabled: true, fingerprint: "chrome" };
  }
  return tls;
}

export function parseV2rayInput(raw) {
  const text = raw.trim();
  if (!text) throw new Error("لینک یا پیکربندی را وارد کنید.");

  if (text.startsWith("{")) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("ساختار JSON معتبر نیست.");
    }
    const out = Array.isArray(parsed.outbounds)
      ? parsed.outbounds.find(
          (o) =>
            o &&
            !["direct", "block", "dns", "selector", "urltest"].includes(o.type),
        )
      : parsed;
    if (!out || !out.type)
      throw new Error("خروجی معتبر در JSON پیدا نشد.");
    return {
      outbound: out,
      label: String(out.type).toUpperCase(),
    };
  }

  const line = text.split(/\r?\n/)[0].trim();

  if (line.startsWith("vless://")) {
    const u = new URL(line);
    const params = u.searchParams;
    const out = {
      type: "vless",
      server: u.hostname,
      server_port: Number(u.port || 443),
      uuid: decodeURIComponent(u.username),
    };
    const flow = params.get("flow");
    if (flow) out.flow = flow;
    const tls = buildTls(params, u.hostname, false);
    if (tls) out.tls = tls;
    const transport = buildTransport(params);
    if (transport) out.transport = transport;
    return {
      outbound: out,
      label:
        params.get("security") === "reality" ? "VLESS · Reality" : "VLESS",
    };
  }

  if (line.startsWith("vmess://")) {
    let v;
    try {
      v = JSON.parse(decodeBase64(line.slice(8)));
    } catch {
      throw new Error("لینک VMess معتبر نیست.");
    }
    const out = {
      type: "vmess",
      server: v.add,
      server_port: Number(v.port || 443),
      uuid: v.id,
      alter_id: Number(v.aid || 0),
      security: v.scy || "auto",
    };
    if (v.tls === "tls") {
      out.tls = {
        enabled: true,
        server_name: v.sni || v.host || v.add,
      };
      if (v.fp) out.tls.utls = { enabled: true, fingerprint: v.fp };
      if (v.alpn)
        out.tls.alpn = String(v.alpn)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    }
    const params = new URLSearchParams();
    if (v.path) params.set("path", v.path);
    if (v.host) params.set("host", v.host);
    if (v.net === "grpc" && v.path) params.set("serviceName", v.path);
    const transport = buildTransport(params, v.net || "tcp");
    if (transport) out.transport = transport;
    return { outbound: out, label: "VMess" };
  }

  if (line.startsWith("trojan://")) {
    const u = new URL(line);
    const params = u.searchParams;
    const out = {
      type: "trojan",
      server: u.hostname,
      server_port: Number(u.port || 443),
      password: decodeURIComponent(u.username),
    };
    const tls = buildTls(params, u.hostname, true);
    if (tls) out.tls = tls;
    const transport = buildTransport(params);
    if (transport) out.transport = transport;
    return { outbound: out, label: "Trojan" };
  }

  if (line.startsWith("ss://")) {
    const withoutHash = line.slice(5).split("#")[0];
    let method, password, host, port;
    if (withoutHash.includes("@")) {
      const [userInfo, hostPort] = withoutHash.split("@");
      const decoded = userInfo.includes(":")
        ? decodeURIComponent(userInfo)
        : decodeBase64(userInfo);
      const colon = decoded.indexOf(":");
      method = decoded.slice(0, colon);
      password = decoded.slice(colon + 1);
      const cleanHostPort = hostPort.split("?")[0];
      const lastColon = cleanHostPort.lastIndexOf(":");
      host = cleanHostPort.slice(0, lastColon).replace(/^\[|\]$/g, "");
      port = Number(cleanHostPort.slice(lastColon + 1));
    } else {
      const decoded = decodeBase64(withoutHash.split("?")[0]);
      const at = decoded.lastIndexOf("@");
      const cred = decoded.slice(0, at);
      const hostPort = decoded.slice(at + 1);
      const colon = cred.indexOf(":");
      method = cred.slice(0, colon);
      password = cred.slice(colon + 1);
      const lastColon = hostPort.lastIndexOf(":");
      host = hostPort.slice(0, lastColon).replace(/^\[|\]$/g, "");
      port = Number(hostPort.slice(lastColon + 1));
    }
    if (!method || !host || !port)
      throw new Error("لینک Shadowsocks معتبر نیست.");
    return {
      outbound: {
        type: "shadowsocks",
        server: host,
        server_port: port,
        method,
        password,
      },
      label: "Shadowsocks",
    };
  }

  if (line.startsWith("hysteria2://") || line.startsWith("hy2://")) {
    const normalized = line.replace(/^hy2:\/\//, "hysteria2://");
    const u = new URL(normalized);
    const params = u.searchParams;
    const out = {
      type: "hysteria2",
      server: u.hostname,
      server_port: Number(u.port || 443),
      password: decodeURIComponent(u.username),
      tls: {
        enabled: true,
        server_name: params.get("sni") || u.hostname,
        ...(params.get("insecure") === "1" ? { insecure: true } : {}),
      },
    };
    const obfs = params.get("obfs");
    if (obfs && obfs !== "none") {
      out.obfs = {
        type: obfs,
        password: params.get("obfs-password") || "",
      };
    }
    return { outbound: out, label: "Hysteria2" };
  }

  if (line.startsWith("tuic://")) {
    const u = new URL(line);
    const params = u.searchParams;
    const out = {
      type: "tuic",
      server: u.hostname,
      server_port: Number(u.port || 443),
      uuid: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password || ""),
      congestion_control: params.get("congestion_control") || "bbr",
      tls: {
        enabled: true,
        server_name: params.get("sni") || u.hostname,
        alpn: (params.get("alpn") || "h3")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        ...(params.get("allow_insecure") === "1" ||
        params.get("insecure") === "1"
          ? { insecure: true }
          : {}),
      },
    };
    return { outbound: out, label: "TUIC" };
  }

  throw new Error(
    "پروتکل لینک پشتیبانی نمی‌شود. از vless، vmess، trojan، ss، hysteria2، tuic یا JSON استفاده کنید.",
  );
}
