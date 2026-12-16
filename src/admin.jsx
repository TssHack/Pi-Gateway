import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  MonitorSmartphone,
  ChartNoAxesCombined,
  ShieldCheck,
  Wifi,
  Route,
  History,
  LogOut,
  UserRound,
  KeyRound,
  Eye,
  EyeOff,
  ArrowLeft,
  Plus,
  X,
  Globe2,
  ChevronLeft,
  Settings2,
  Download,
  FileUp,
  Search,
  Smartphone,
  Cable,
  SlidersHorizontal,
  LockKeyhole,
  Menu,
  Check,
  Trash2,
  ArrowDownLeft,
  BellRing,
  CheckCircle2,
  XCircle,
  Link2,
} from "lucide-react";
import {
  fa,
  stamp,
  total,
  Size,
  MB,
  GB,
  status,
  getLabels,
  profile,
  Brand,
  Chart,
  Transfer,
  Sync,
  Waiting,
  useData,
  Orbit,
  DeveloperCredit,
} from "./shared";
import { parseV2rayInput } from "./v2ray";
import { LangProvider, LangToggle, ThemeToggle, useLang } from "./i18n";

const navIcons = [
  ["home", "navHome", House],
  ["devices", "navDevices", MonitorSmartphone],
  ["usage", "navUsage", ChartNoAxesCombined],
  ["vpn", "navVpn", ShieldCheck],
  ["wifi", "navWifi", Wifi],
  ["proxy", "navProxy", Route],
  ["events", "navEvents", History],
];

const getActions = (t) => ({
  device: t.actDevice,
  reset: t.actReset,
  delete: t.actDelete,
  select: t.actSelect,
  removeProfile: t.actRemoveProfile,
  import: t.actImport,
  wifi: t.actWifi,
  proxy: t.actProxy,
  dismissRequest: t.actDismissReq,
});

function Login({ m }) {
  const { t } = useLang();
  const [show, toggle] = useState(false);
  return (
    <main className="signin">
      <section className="art">
        <Orbit />
        <div>
          <Brand />
          <span>{t.networkCenter}</span>
        </div>
      </section>
      <div className="formWrap">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            m.refresh(Object.fromEntries(new FormData(e.target)), "/login");
          }}
        >
          <div className="between loginTop">
            <div className="brandSmall">
              <Brand />
            </div>
            <div className="tools">
              <ThemeToggle />
              <LangToggle />
            </div>
          </div>
          <span className="square">
            <LockKeyhole />
          </span>
          <h1>{t.adminLogin}</h1>
          <p>{t.adminLoginDesc}</p>
          <label>
            {t.username}
            <div className="control">
              <UserRound />
              <input
                dir="ltr"
                name="user"
                autoComplete="username"
                required
                maxLength={48}
              />
            </div>
          </label>
          <label>
            {t.password}
            <div className="control">
              <KeyRound />
              <input
                dir="ltr"
                name="password"
                autoComplete="current-password"
                type={show ? "text" : "password"}
                required
                maxLength={256}
              />
              <button
                type="button"
                className="icon"
                aria-label={show ? t.hidePass : t.showPass}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {m.error && <p role="alert">{m.error}</p>}
          <button disabled={m.busy} className="primary">
            {m.busy ? t.signingIn : t.signInBtn}
            <ArrowLeft className="dirIcon" />
          </button>
          <DeveloperCredit compact />
        </form>
      </div>
    </main>
  );
}

function buildRows(data) {
  let list = Object.entries(data.devices).map(([id, d]) => ({
    ...data.leases[d.mac],
    ...d,
    id,
  }));
  for (const [mac, val] of Object.entries(data.leases))
    if (!list.some((d) => d.mac === mac)) list.push({ ...val, mac });
  return list.sort(
    (a, b) =>
      Number(!!a.id) - Number(!!b.id) ||
      Number(!!b.online) - Number(!!a.online) ||
      total(b) - total(a),
  );
}

function exportCsv(list) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [
        "IP,MAC,DownloadBytes,UploadBytes,QuotaBytes,Mode\n" +
          list
            .map((d) =>
              [
                "192.168.77." + d.id,
                d.mac,
                d.rx || 0,
                d.tx || 0,
                d.cap,
                d.mode,
              ].join(","),
            )
            .join("\n"),
      ],
      { type: "text/csv" },
    ),
  );
  link.download = "gateway.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Devices({ rows, time, open, home = false, report = false }) {
  const { lang, t } = useLang();
  const labels = getLabels(t);
  const [text, search] = useState(""),
    [filter, change] = useState("all");
  const list = rows.filter(
    (d) =>
      (filter === "all" ||
        (filter === "online" && d.online) ||
        (filter === "pending" && !d.id) ||
        (filter === "off" &&
          d.id &&
          ["spent", "off", "expired"].includes(status(d, time)))) &&
      [d.mac, d.name, d.ip, d.id && "192.168.77." + d.id]
        .join(" ")
        .toLowerCase()
        .includes(text.toLowerCase()),
  );
  return (
    <section className="box clients">
      <div className="between">
        <h2>
          {report ? t.usagePerDevice : home ? t.networkDevices : t.deviceList}
          <em>{fa(list.length, 0, lang)}</em>
        </h2>
        {home ? (
          <a href="#devices">
            {t.showAll} <ChevronLeft className="dirIcon" />
          </a>
        ) : report ? (
          <button onClick={() => exportCsv(list)}>
            <Download /> {t.exportCsv}
          </button>
        ) : (
          <div className="tools">
            <div className="control">
              <Search />
              <input
                aria-label={t.searchAria}
                value={text}
                onChange={(e) => search(e.target.value)}
                placeholder={t.searchPlaceholder}
              />
            </div>
            <select
              aria-label={t.filterAria}
              onChange={(e) => change(e.target.value)}
              value={filter}
            >
              <option value="all">{t.filterAll}</option>
              <option value="online">{t.filterOnline}</option>
              <option value="pending">{t.filterPending}</option>
              <option value="off">{t.filterOff}</option>
            </select>
          </div>
        )}
      </div>
      <div className="item titles">
        {(report
          ? [t.colDevice, t.download, t.upload, t.colTotal, ""]
          : [t.colDevice, t.colIp, t.colAccess, t.colUsageQuota, ""]
        ).map((k) => (
          <span key={k}>{k}</span>
        ))}
      </div>
      {list.slice(0, home ? 5 : undefined).map((d) => {
        const st = status(d, time),
          fixed = d.id ? "192.168.77." + d.id : null;
        return (
          <div key={d.mac} className="item">
            <div className="identity">
              <span className={"square " + (d.online ? "here" : "")}>
                <Smartphone />
              </span>
              <div>
                <strong>{d.name || t.unnamed}</strong>
                <small dir="ltr">{d.mac}</small>
              </div>
            </div>
            {report ? (
              <>
                <div>
                  <small className="mobile">{t.download} </small>
                  <Size v={d.rx} />
                </div>
                <div>
                  <small className="mobile">{t.upload} </small>
                  <Size v={d.tx} />
                </div>
                <div>
                  <small className="mobile">{t.totalShort} </small>
                  <Size v={total(d)} />
                </div>
              </>
            ) : (
              <>
                <div>
                  <bdi>{fixed || d.ip || "—"}</bdi>
                  <small>
                    {fixed && d.ip && fixed !== d.ip
                      ? t.reconnectNeeded
                      : d.online
                        ? t.online
                        : t.offline}{" "}
                    {d.online && d.signal ? <bdi>{d.signal} dBm</bdi> : null}
                  </small>
                </div>
                <div>
                  <span
                    className={
                      "badge " +
                      (st === "pending"
                        ? "amber"
                        : st === "vpn"
                          ? "purple"
                          : st === "off" || st === "spent" || st === "expired"
                            ? "gray"
                            : "ok")
                    }
                  >
                    {labels[st]}
                  </span>
                  {d.speed > 0 && (
                    <small>
                      {fa(d.speed, 0, lang)} {t.mbpsShort}
                    </small>
                  )}
                </div>
                <div>
                  {d.id ? (
                    <>
                      <Size v={total(d)} /> /{" "}
                      {d.cap ? <Size v={d.cap} /> : t.unlimited}
                      {d.cap > 0 && <progress value={total(d)} max={d.cap} />}
                    </>
                  ) : (
                    "—"
                  )}
                </div>
              </>
            )}
            <button
              type="button"
              className={!d.id ? "soft" : ""}
              onClick={() => open(report ? "detail" : "device", d)}
            >
              {report ? t.details : d.id ? t.manage : t.reviewAccess}
              <ChevronLeft className="dirIcon" />
            </button>
          </div>
        );
      })}
      {!list.length && (
        <p className="empty">{home ? t.noDevicesHome : t.noDevicesList}</p>
      )}
    </section>
  );
}

function RequestsBox({ data, open, m, note }) {
  const { lang, t } = useLang();
  const [busyMac, setBusyMac] = useState("");
  const entries = Object.entries(data.requests || {}).sort(
    (a, b) => (b[1].time || 0) - (a[1].time || 0),
  );
  if (!entries.length) return null;

  const findExisting = (mac) => {
    for (const [id, dev] of Object.entries(data.devices || {})) {
      if (dev.mac === mac) return { ...dev, id };
    }
    return null;
  };

  const dismiss = async (mac) => {
    setBusyMac(mac);
    const ok = await m.refresh({ op: "dismissRequest", mac });
    setBusyMac("");
    if (ok) note(t.reqDismissed);
  };

  return (
    <section className="box reqBox">
      <div className="between">
        <h2>
          <BellRing /> {t.accessRequests}
          <em>{fa(entries.length, 0, lang)}</em>
        </h2>
        <small>{t.approveHint}</small>
      </div>
      <div className="reqList">
        {entries.map(([mac, req]) => {
          const existing = findExisting(mac);
          const lease = data.leases?.[mac] || {};
          const merged = existing
            ? {
                ...lease,
                ...existing,
                name: req.name || existing.name,
                mode: existing.mode === "off" ? "vpn" : existing.mode,
              }
            : {
                ...lease,
                mac,
                ip: req.ip || lease.ip,
                name: req.name || lease.name || "",
                mode: "vpn",
              };
          return (
            <div className="reqCard" key={mac}>
              <div className="identity">
                <span className={"square " + (lease.online ? "here" : "")}>
                  <Smartphone />
                </span>
                <div>
                  <strong>
                    {req.name || t.newUser}
                    {existing && (
                      <span className="badge amber">{t.renewalBadge}</span>
                    )}
                  </strong>
                  {req.note && <p className="reqNote">{req.note}</p>}
                  <small>
                    <bdi>{req.ip || lease.ip || "—"}</bdi> · <bdi>{mac}</bdi>
                    {req.time ? ` · ${stamp(req.time, false, lang)}` : ""}
                  </small>
                </div>
              </div>
              <div className="tools">
                <button
                  type="button"
                  className="primary"
                  onClick={() => open("device", merged)}
                >
                  <CheckCircle2 /> {t.approveBtn}
                </button>
                <button
                  type="button"
                  className="danger"
                  disabled={busyMac === mac}
                  onClick={() => dismiss(mac)}
                >
                  <XCircle /> {t.dismissBtn}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Dashboard({ m }) {
  const { lang, t } = useLang();
  const actions = getActions(t);
  const readPage = () =>
    navIcons.find(([id]) => id === location.hash.slice(1)) || navIcons[0];
  const [[page, titleKey], go] = useState(readPage),
    [menu, toggle] = useState(false),
    [modal, show] = useState(null),
    [notice, note] = useState("");
  const d = m.data,
    rows = buildRows(d),
    pending = rows.filter((r) => !r.id),
    reqCount = Object.keys(d.requests || {}).length,
    attentionCount = new Set([
      ...pending.map((r) => r.mac),
      ...Object.keys(d.requests || {}),
    ]).size,
    registered = rows.filter((r) => r.id).sort((a, b) => total(b) - total(a));
  const open = (op, item = {}) => {
    m.fail("");
    show({ op, item });
  };
  useEffect(() => {
    const on = () => {
      go(readPage());
      toggle(false);
      scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => note(""), 5500);
    return () => clearTimeout(timer);
  }, [notice]);
  const connected =
    d.wan &&
    d.route &&
    (d.profiles[d.selected] !== "WireGuard" ||
      (d.handshake && d.time - d.handshake < 190));
  const volume = registered.reduce(
    (o, r) => ({ tx: o.tx + (r.tx || 0), rx: o.rx + (r.rx || 0) }),
    { rx: 0, tx: 0 },
  );
  const sideLinks = navIcons.map(([key, labelKey, Icon]) => (
    <a
      key={key}
      href={"#" + key}
      aria-current={page === key ? "page" : undefined}
      onClick={() => toggle(false)}
    >
      <Icon />
      {t[labelKey]}
      {key === "devices" && attentionCount > 0 && (
        <em>{fa(attentionCount, 0, lang)}</em>
      )}
    </a>
  ));
  const exit = (
    <button onClick={() => m.refresh({}, "/logout")}>
      <LogOut /> {t.logout}
    </button>
  );
  return (
    <div className="layout">
      <aside>
        <Brand />
        <nav>{sideLinks}</nav>
        <div className="sideEnd">
          <div className="identity">
            <span className="square">
              <UserRound />
            </span>
            <div>
              <strong>{d.account || "ehsan"}</strong>
              <small>{t.networkAdmin}</small>
            </div>
          </div>
          {exit}
          <DeveloperCredit compact />
        </div>
      </aside>
      <div className="mobileBar">
        {sideLinks.slice(0, 4)}
        <button onClick={() => toggle(!menu)}>
          <Menu /> {t.moreMenu}
        </button>
      </div>
      {menu && (
        <Pop title={t.adminMenuTitle} close={() => toggle(false)}>
          <nav>
            {sideLinks.slice(4)}
            {exit}
          </nav>
        </Pop>
      )}
      <main className="workspace">
        <header>
          <div>
            <div className="smallLogo">
              <Brand />
            </div>
            <h1>{t[titleKey]}</h1>
          </div>
          <div className="tools">
            <ThemeToggle />
            <LangToggle />
            <Sync model={m} />
            <button className="primary" onClick={() => open("device")}>
              <Plus /> {t.newDevice}
            </button>
          </div>
        </header>
        {m.error && !modal && <p role="alert">{m.error}</p>}
        {page === "home" && (
          <>
            <RequestsBox data={d} open={open} m={m} note={note} />
            <div className="overview">
              <section className="tunnel">
                <Orbit />
                <div className="tunnelText">
                  <span className={"badge " + (connected ? "mint" : "amber")}>
                    {connected ? t.tunnelConnected : t.connUnknown}
                  </span>
                  <div>
                    <small>{d.profiles[d.selected]}</small>
                    <h2>{profile(d.selected, lang)}</h2>
                  </div>
                  <a href="#vpn">
                    {t.manageConn} <ArrowLeft className="dirIcon" />
                  </a>
                </div>
              </section>
              <section className="box network">
                <div className="between">
                  <h2>
                    <Wifi />
                    <bdi>{d.ssid}</bdi>
                  </h2>
                  <a href="#wifi" aria-label={t.wifiSettings}>
                    <Settings2 />
                  </a>
                </div>
                <div className="networkStats">
                  <div>
                    <strong>
                      {fa(rows.filter((r) => r.online).length, 0, lang)}
                    </strong>
                    <small>{t.connectedDevices}</small>
                  </div>
                  <a href="#devices">
                    <strong>{fa(reqCount || pending.length, 0, lang)}</strong>
                    <small>
                      {reqCount ? t.accessRequestStat : t.pendingApproval}
                    </small>
                  </a>
                </div>
                <div className="networkFoot">
                  <span>
                    <Cable />
                    {d.wan ? t.wanConnected : t.wanDisconnected}
                  </span>
                  <span>
                    <Wifi />
                    {d.band === "a" ? t.band5 : t.band24}
                  </span>
                </div>
              </section>
            </div>
            <Devices rows={rows} time={d.time} open={open} home />
            <div className="stats">
              <Chart rows={registered} time={d.time} />
              <section className="box">
                <h2>
                  <ArrowDownLeft /> {t.grandTotal}
                </h2>
                <strong className="grand">
                  <Size v={total(volume)} />
                </strong>
                <Transfer item={volume} />
                <a href="#usage" className="more">
                  {t.usageReportLink} <ArrowLeft className="dirIcon" />
                </a>
              </section>
            </div>
          </>
        )}
        {page === "devices" && (
          <>
            <RequestsBox data={d} open={open} m={m} note={note} />
            <Devices rows={rows} time={d.time} open={open} />
          </>
        )}
        {page === "usage" && (
          <>
            <Chart rows={registered} time={d.time} />
            <Devices report rows={registered} time={d.time} open={open} />
          </>
        )}
        {page === "vpn" && (
          <section className="box">
            <div className="between">
              <h2>
                <ShieldCheck /> {t.vpnProfiles}
              </h2>
              <button className="soft" onClick={() => open("import")}>
                <FileUp /> {t.addProfile}
              </button>
            </div>
            {Object.entries(d.profiles).map(([id, proto]) => (
              <div className="line" key={id}>
                <div className="identity">
                  <span className="square">
                    <Globe2 />
                  </span>
                  <div>
                    <strong>{profile(id, lang)}</strong>
                    <small>{proto}</small>
                  </div>
                </div>
                {id === d.selected && (
                  <span className={"badge " + (connected ? "ok" : "amber")}>
                    {connected ? t.activeBadge : t.selectedBadge}
                  </span>
                )}
                <div className="tools">
                  <button onClick={() => open("select", { id })}>
                    {id === d.selected ? t.reconnect : t.select}
                  </button>
                  {!["az", "de", "tr", d.selected].includes(id) && (
                    <button
                      className="danger icon"
                      aria-label={t.remove}
                      onClick={() => open("removeProfile", { id })}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <p>{t.vpnNote}</p>
            {d.handshake > 0 && (
              <small>
                {t.lastWgHandshake} {stamp(d.handshake, true, lang)}
              </small>
            )}
          </section>
        )}
        {page === "wifi" && (
          <section className="box info">
            <div className="between">
              <h2>
                <Wifi />
                <bdi>{d.ssid}</bdi>
              </h2>
              <button onClick={() => open("wifi")}>
                <SlidersHorizontal /> {t.edit}
              </button>
            </div>
            <div>
              {t.activeBand} <b>{d.band === "a" ? t.band5 : t.band24}</b>
            </div>
            <div>
              {t.portalIpLabel} <bdi>192.168.77.1</bdi>
            </div>
            <div>
              {t.staticIpRange} <bdi>192.168.77.2 – 199</bdi>
            </div>
            <div>
              {t.tempIpRange} <bdi>192.168.77.200 – 249</bdi>
            </div>
          </section>
        )}
        {page === "proxy" && (
          <section className="box">
            <div className="between">
              <h2>
                <Route />
                {t.sharedProxy}
              </h2>
              <button onClick={() => open("proxy")}>
                <Settings2 /> {t.settings}
              </button>
            </div>
            {d.proxy ? (
              <div className="line">
                <bdi>
                  {d.proxy.type} · {d.proxy.host}:{d.proxy.port}
                </bdi>
                <span>{d.proxyUp ? t.serviceOn : t.serviceOff}</span>
              </div>
            ) : (
              <p className="empty">{t.noProxyYet}</p>
            )}
            <p>{t.proxyNote}</p>
          </section>
        )}
        {page === "events" && (
          <section className="box">
            <h2>
              <History /> {t.recentChanges}
            </h2>
            {[...d.events].reverse().map(({ action, time }, i) => {
              const [key, x] = action.split(" ");
              return (
                <div className="line" key={i}>
                  <strong>
                    {actions[key]}{" "}
                    {["device", "reset", "delete"].includes(key) ? (
                      <bdi>192.168.77.{x}</bdi>
                    ) : (
                      x
                    )}
                  </strong>
                  <small>{stamp(time, true, lang)}</small>
                </div>
              );
            })}
            {!d.events.length && <p>{t.noEventsYet}</p>}
          </section>
        )}
      </main>
      {modal && (
        <Editor
          key={modal.op}
          {...modal}
          m={m}
          open={open}
          close={() => {
            show(null);
            m.fail("");
          }}
          note={note}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          <Check />
          {notice}
        </div>
      )}
    </div>
  );
}

function Pop({ title, children, close }) {
  const { t } = useLang();
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="between popTitle">
        <h2>{title}</h2>
        <button className="icon" aria-label={t.close} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function Field({ label, ...props }) {
  return (
    <label>
      {label}
      <input dir="ltr" {...props} />
    </label>
  );
}

function Editor({ op, item: r, close, m, open, note }) {
  const { lang, t } = useLang();
  const actions = getActions(t);
  const [saving, setSaving] = useState(false);
  const initCapBytes = Number(r.cap || 0);
  const initIsGb = initCapBytes >= GB || initCapBytes === 0;
  const [capUnit, setCapUnit] = useState(initIsGb ? "GB" : "MB");
  const [capVal, setCapVal] = useState(
    initCapBytes
      ? String(Number((initCapBytes / (initIsGb ? GB : MB)).toFixed(2)))
      : "0",
  );
  const [importProto, setImportProto] = useState("singbox");
  const [v2raw, setV2raw] = useState("");
  let v2preview = null,
    v2err = "";
  if (op === "import" && importProto === "singbox" && v2raw.trim()) {
    try {
      v2preview = parseV2rayInput(v2raw);
    } catch (err) {
      v2err = err.message;
    }
  }
  const d = m.data,
    id = r.id,
    p = d.proxy || {},
    ix = Number(r.ip?.split(".").pop());
  const suggestion =
    id ||
    (ix >= 2 && ix <= 199 && !d.devices[ix]
      ? ix
      : Array.from({ length: 198 }, (_, i) => i + 2).find(
          (i) => !d.devices[i],
        ));
  const local = r.until ? new Date(r.until * 1000) : null;
  if (local) local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  const top = Object.entries(r.top || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  const submit = async (e) => {
    e.preventDefault();
    const body = { op, id, ...Object.fromEntries(new FormData(e.target)) };
    if (op === "device") {
      body.mac = body.mac.trim().toLowerCase();
      const mult = capUnit === "GB" ? GB : MB;
      body.cap = Math.max(0, Math.round(Number(capVal || 0) * mult));
      body.speed = Number(body.speed);
      body.until = body.until ? Math.floor(Date.parse(body.until) / 1000) : 0;
    }
    if (op === "import") {
      if (importProto === "singbox") {
        try {
          const parsed = parseV2rayInput(v2raw);
          body.protocol = "singbox";
          body.config = JSON.stringify(parsed.outbound);
        } catch (err) {
          return m.fail(err.message);
        }
      } else {
        if (body.config.size > 65000) return m.fail(t.fileTooLarge);
        body.config = await body.config.text();
      }
    }
    setSaving(true);
    const ok = await m.refresh(body);
    setSaving(false);
    if (ok) {
      close();
      note(
        op === "device" && r.ip && r.ip !== "192.168.77." + body.id
          ? t.reconnectToast
          : t.savedToast,
      );
    }
  };
  return (
    <Pop
      title={
        op === "detail"
          ? r.name
          : op === "device"
            ? id
              ? t.manageDevice
              : t.registerDevice
            : actions[op]
      }
      close={() => !saving && close()}
    >
      {op === "detail" ? (
        <>
          <Transfer item={r} />
          <Chart rows={[r]} time={d.time} />
          <h3>{t.topDestinations}</h3>
          {top.map(([addr, v]) => (
            <div key={addr}>
              <div className="between">
                <bdi>{addr}</bdi>
                <Size v={v} />
              </div>
              <progress max={top[0][1] || 1} value={v} />
            </div>
          ))}
          {!top.length && <p>{t.noDestYet}</p>}
          <small>{t.destNote}</small>
        </>
      ) : (
        <form onSubmit={submit}>
          {op === "device" && (
            <>
              <div className="fields">
                <Field
                  label={t.deviceName}
                  dir="auto"
                  name="name"
                  defaultValue={r.name || ""}
                  maxLength="45"
                  required
                />
                <Field
                  label={t.macAddr}
                  name="mac"
                  defaultValue={r.mac || ""}
                  readOnly={!!r.mac}
                  pattern="([a-fA-F0-9]{2}:){5}[a-fA-F0-9]{2}"
                  required
                  placeholder="00:00:00:00:00:00"
                />
                <Field
                  label={t.staticIpLast}
                  name="id"
                  defaultValue={suggestion}
                  readOnly={!!id}
                  type="number"
                  min="2"
                  max="199"
                  required
                />
                <label>
                  {t.internetRoute}
                  <select name="mode" defaultValue={r.mode || "off"}>
                    {Object.entries(t.modes)
                      .filter(([k]) => k !== "pending")
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  {t.quotaLabel}
                  <div className="unitInput">
                    <input
                      dir="ltr"
                      name="cap"
                      type="number"
                      value={capVal}
                      onChange={(e) => setCapVal(e.target.value)}
                      step="any"
                      min="0"
                      required
                    />
                    <select
                      aria-label={t.quotaUnitAria}
                      value={capUnit}
                      onChange={(e) => setCapUnit(e.target.value)}
                    >
                      <option value="GB">{t.gbLabel}</option>
                      <option value="MB">{t.mbLabel}</option>
                    </select>
                  </div>
                </label>
                <Field
                  label={t.speedEachWay}
                  name="speed"
                  type="number"
                  min="0"
                  max="1000"
                  defaultValue={r.speed || 0}
                  required
                />
              </div>
              <div className="presets" aria-label={t.presetsAria}>
                {[
                  [t.unlimited, "0", "GB"],
                  [t.preset500mb, "500", "MB"],
                  [t.preset1gb, "1", "GB"],
                  [t.preset5gb, "5", "GB"],
                  [t.preset10gb, "10", "GB"],
                  [t.preset50gb, "50", "GB"],
                ].map(([lbl, val, unit]) => (
                  <button
                    key={lbl}
                    type="button"
                    className={
                      "chip" +
                      (capVal === val && (val === "0" || capUnit === unit)
                        ? " active"
                        : "")
                    }
                    onClick={() => {
                      setCapVal(val);
                      setCapUnit(unit);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <Field
                label={t.expiryLocal}
                name="until"
                type="datetime-local"
                defaultValue={local ? local.toISOString().slice(0, 16) : ""}
              />
              <p>{t.quotaHelp}</p>
              {id && (
                <div className="tools">
                  <button type="button" onClick={() => open("detail", r)}>
                    {t.reportBtn}
                  </button>
                  <button type="button" onClick={() => open("reset", r)}>
                    {t.resetUsageBtn}
                  </button>
                  <button
                    className="danger"
                    type="button"
                    onClick={() => open("delete", r)}
                  >
                    {t.deleteDeviceBtn}
                  </button>
                </div>
              )}
            </>
          )}
          {op === "import" && (
            <>
              <Field
                label={t.profileIdLabel}
                name="id"
                required
                pattern="[a-z][a-z0-9_]{0,17}"
                placeholder={t.profileIdPlaceholder}
              />
              <label>
                {t.protocolLabel}
                <select
                  name="protocol"
                  value={importProto}
                  onChange={(e) => setImportProto(e.target.value)}
                >
                  <option value="singbox">{t.v2rayOption}</option>
                  <option value="wg">WireGuard (.conf)</option>
                  <option value="ovpn">OpenVPN (.ovpn)</option>
                </select>
              </label>
              {importProto === "singbox" ? (
                <>
                  <label>
                    {t.v2rayLinkLabel}
                    <textarea
                      dir="ltr"
                      rows={5}
                      value={v2raw}
                      onChange={(e) => setV2raw(e.target.value)}
                      placeholder={t.v2rayLinkPlaceholder}
                      required
                    />
                  </label>
                  {v2preview && (
                    <div className="protoPreview">
                      <Link2 />
                      <span>{t.detectedProto}</span>
                      <span className="badge ok">{v2preview.label}</span>
                      <bdi>
                        {v2preview.outbound.server}:
                        {v2preview.outbound.server_port}
                      </bdi>
                    </div>
                  )}
                  {v2err && <p role="alert">{v2err}</p>}
                  <p>{t.v2rayHelp}</p>
                </>
              ) : (
                <>
                  <Field
                    label={t.configFileLabel}
                    type="file"
                    name="config"
                    accept={importProto === "wg" ? ".conf" : ".ovpn"}
                    required
                  />
                  <p>{t.wgOvpnHelp}</p>
                </>
              )}
            </>
          )}
          {op === "proxy" && (
            <>
              <label>
                {t.connType}
                <select name="type" defaultValue={p.type}>
                  <option value="socks5">SOCKS5</option>
                  <option value="http-connect">HTTP CONNECT</option>
                </select>
              </label>
              <Field
                label={t.serverIpv4}
                name="host"
                defaultValue={p.host}
                required
              />
              <Field
                label={t.portLabel}
                name="port"
                type="number"
                min="1"
                max="65535"
                required
                defaultValue={p.port || 1080}
              />
              <Field name="user" label={t.optionalUser} />
              <Field
                name="pass"
                label={t.proxyPass}
                type="password"
                autoComplete="new-password"
              />
              <p>{t.proxyReenterNote}</p>
            </>
          )}
          {op === "wifi" && (
            <>
              <Field
                label={t.wifiName}
                name="ssid"
                defaultValue={d.ssid}
                maxLength={32}
                required
              />
              <Field
                label={t.wifiNewPass}
                type="password"
                name="pass"
                autoComplete="new-password"
                minLength={8}
                maxLength={63}
              />
              <label>
                {t.freqBand}
                <select name="band" defaultValue={d.band}>
                  <option value="bg">{t.band24}</option>
                  <option value="a">{t.band5}</option>
                </select>
              </label>
              <p>{t.wifiDisconnectNote}</p>
            </>
          )}
          {["select", "reset", "removeProfile", "delete"].includes(op) && (
            <p>
              {op === "select" ? t.confirmSelect : t.confirmDanger}{" "}
              <b>{r.name || profile(id, lang)}</b>
            </p>
          )}
          {m.error && <p role="alert">{m.error}</p>}
          <button className="primary" type="submit" disabled={saving}>
            {saving ? t.saving : t.confirmSave}
          </button>
        </form>
      )}
    </Pop>
  );
}

function App() {
  const model = useData("/api");
  return model.denied ? (
    <Login m={model} />
  ) : model.data ? (
    <Dashboard m={model} />
  ) : (
    <Waiting model={model} />
  );
}

createRoot(document.getElementById("root")).render(
  <LangProvider page="admin">
    <App />
  </LangProvider>,
);
