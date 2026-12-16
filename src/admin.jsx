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
  Network,
  SlidersHorizontal,
  LockKeyhole,
  Clock3,
  Menu,
  Check,
  Trash2,
  ArrowUpRight,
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
  labels,
  modes,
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
const nav = [
  ["home", "نمای کلی", House],
  ["devices", "دستگاه‌ها", MonitorSmartphone],
  ["usage", "گزارش مصرف", ChartNoAxesCombined],
  ["vpn", "اتصال VPN", ShieldCheck],
  ["wifi", "وای‌فای", Wifi],
  ["proxy", "پراکسی", Route],
  ["events", "رویدادها", History],
];
const actions = {
  device: "ثبت یا تغییر دستگاه",
  reset: "بازنشانی مصرف",
  delete: "حذف دستگاه",
  select: "انتخاب تونل",
  removeProfile: "حذف پروفایل",
  import: "ورود پروفایل",
  wifi: "تغییر وای‌فای",
  proxy: "تغییر پراکسی",
  dismissRequest: "رد درخواست دسترسی",
};
function Login({ m }) {
  const [show, toggle] = useState(false);
  return (
    <main className="signin">
      <section className="art">
        <Orbit />
        <div>
          <Brand />
          <span>مرکز مدیریت شبکه</span>
        </div>
      </section>
      <div className="formWrap">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            m.refresh(Object.fromEntries(new FormData(e.target)), "/login");
          }}
        >
          <div className="brandSmall">
            <Brand />
          </div>
          <span className="square">
            <LockKeyhole />
          </span>
          <h1>ورود به پنل مدیر</h1>
          <p>برای مدیریت شبکه، وارد حساب خود شوید.</p>
          <label>
            نام کاربری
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
            رمز عبور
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
                aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {m.error && <p role="alert">{m.error}</p>}
          <button disabled={m.busy} className="primary">
            {m.busy ? "در حال ورود…" : "ورود به مدیریت"}
            <ArrowLeft />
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
          {report
            ? "مصرف هر دستگاه"
            : home
              ? "دستگاه‌های شبکه"
              : "فهرست دستگاه‌ها"}
          <em>{fa(list.length)}</em>
        </h2>
        {home ? (
          <a href="#devices">
            نمایش همه <ChevronLeft />
          </a>
        ) : report ? (
          <button onClick={() => exportCsv(list)}>
            <Download /> دریافت CSV
          </button>
        ) : (
          <div className="tools">
            <div className="control">
              <Search />
              <input
                aria-label="جست‌وجو"
                value={text}
                onChange={(e) => search(e.target.value)}
                placeholder="نام، آدرس IP یا MAC"
              />
            </div>
            <select
              aria-label="فیلتر"
              onChange={(e) => change(e.target.value)}
              value={filter}
            >
              <option value="all">همه</option>
              <option value="online">متصل</option>
              <option value="pending">منتظر تأیید</option>
              <option value="off">بدون دسترسی</option>
            </select>
          </div>
        )}
      </div>
      <div className="item titles">
        {(report
          ? ["دستگاه", "دانلود", "آپلود", "مجموع مصرف", ""]
          : ["دستگاه", "آدرس IP", "دسترسی", "مصرف / سهمیه", ""]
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
                <strong>{d.name || "بدون نام"}</strong>
                <small dir="ltr">{d.mac}</small>
              </div>
            </div>
            {report ? (
              <>
                <div>
                  <small className="mobile">دانلود </small>
                  <Size v={d.rx} />
                </div>
                <div>
                  <small className="mobile">آپلود </small>
                  <Size v={d.tx} />
                </div>
                <div>
                  <small className="mobile">مجموع </small>
                  <Size v={total(d)} />
                </div>
              </>
            ) : (
              <>
                <div>
                  <bdi>{fixed || d.ip || "—"}</bdi>
                  <small>
                    {fixed && d.ip && fixed !== d.ip
                      ? "نیاز به اتصال مجدد"
                      : d.online
                        ? "متصل"
                        : "آفلاین"}{" "}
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
                  {d.speed > 0 && <small>{fa(d.speed)} مگابیت</small>}
                </div>
                <div>
                  {d.id ? (
                    <>
                      <Size v={total(d)} /> /{" "}
                      {d.cap ? <Size v={d.cap} /> : "نامحدود"}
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
              {report ? "جزئیات" : d.id ? "مدیریت" : "بررسی دسترسی"}
              <ChevronLeft />
            </button>
          </div>
        );
      })}
      {!list.length && (
        <p className="empty">
          {home
            ? "هنوز دستگاهی به این شبکه وصل نشده است."
            : "دستگاهی در این فهرست نیست."}
        </p>
      )}
    </section>
  );
}
function RequestsBox({ data, open, m, note }) {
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
    if (ok) note("درخواست حذف شد.");
  };

  return (
    <section className="box reqBox">
      <div className="between">
        <h2>
          <BellRing /> درخواست‌های اینترنت
          <em>{fa(entries.length)}</em>
        </h2>
        <small>تأیید هر درخواست بلافاصله دسترسی کاربر را فعال می‌کند</small>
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
                    {req.name || "کاربر جدید"}
                    {existing && <span className="badge amber">تمدید</span>}
                  </strong>
                  {req.note && <p className="reqNote">{req.note}</p>}
                  <small>
                    <bdi>{req.ip || lease.ip || "—"}</bdi> ·{" "}
                    <bdi>{mac}</bdi>
                    {req.time ? ` · ${stamp(req.time, false)}` : ""}
                  </small>
                </div>
              </div>
              <div className="tools">
                <button
                  type="button"
                  className="primary"
                  onClick={() => open("device", merged)}
                >
                  <CheckCircle2 /> تأیید و تنظیم دسترسی
                </button>
                <button
                  type="button"
                  className="danger"
                  disabled={busyMac === mac}
                  onClick={() => dismiss(mac)}
                >
                  <XCircle /> رد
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
  const readPage = () =>
    nav.find(([id]) => id === location.hash.slice(1)) || nav[0];
  const [[page, title], go] = useState(readPage),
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
    const t = setTimeout(() => note(""), 5500);
    return () => clearTimeout(t);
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
  const sideLinks = nav.map(([key, label, Icon]) => (
    <a
      key={key}
      href={"#" + key}
      aria-current={page === key ? "page" : undefined}
      onClick={() => toggle(false)}
    >
      <Icon />
      {label}
      {key === "devices" && attentionCount > 0 && (
        <em>{fa(attentionCount)}</em>
      )}
    </a>
  ));
  const exit = (
    <button onClick={() => m.refresh({}, "/logout")}>
      <LogOut /> خروج از حساب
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
              <small>مدیر شبکه</small>
            </div>
          </div>
          {exit}
          <DeveloperCredit compact />
        </div>
      </aside>
      <div className="mobileBar">
        {sideLinks.slice(0, 4)}
        <button onClick={() => toggle(!menu)}>
          <Menu /> بیشتر
        </button>
      </div>
      {menu && (
        <Pop title="منوی مدیریت" close={() => toggle(false)}>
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
            <h1>{title}</h1>
          </div>
          <div className="tools">
            <Sync model={m} />
            <button className="primary" onClick={() => open("device")}>
              <Plus /> دستگاه جدید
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
                    {connected ? "تونل متصل" : "اتصال نامشخص"}
                  </span>
                  <div>
                    <small>{d.profiles[d.selected]}</small>
                    <h2>{profile(d.selected)}</h2>
                  </div>
                  <a href="#vpn">
                    مدیریت اتصال <ArrowLeft />
                  </a>
                </div>
              </section>
              <section className="box network">
                <div className="between">
                  <h2>
                    <Wifi />
                    {d.ssid}
                  </h2>
                  <a href="#wifi" aria-label="تنظیمات شبکه">
                    <Settings2 />
                  </a>
                </div>
                <div className="networkStats">
                  <div>
                    <strong>{fa(rows.filter((r) => r.online).length)}</strong>
                    <small>دستگاه متصل</small>
                  </div>
                  <a href="#devices">
                    <strong>{fa(reqCount || pending.length)}</strong>
                    <small>{reqCount ? "درخواست دسترسی" : "منتظر تأیید"}</small>
                  </a>
                </div>
                <div className="networkFoot">
                  <span>
                    <Cable />
                    {d.wan ? "کابل متصل" : "کابل قطع"}
                  </span>
                  <span>
                    <Wifi />
                    {d.band === "a" ? "۵" : "۲٫۴"} گیگاهرتز
                  </span>
                </div>
              </section>
            </div>
            <Devices rows={rows} time={d.time} open={open} home />
            <div className="stats">
              <Chart rows={registered} time={d.time} />
              <section className="box">
                <h2>
                  <ArrowDownLeft /> مجموع مصرف
                </h2>
                <strong className="grand">
                  <Size v={total(volume)} />
                </strong>
                <Transfer item={volume} />
                <a href="#usage" className="more">
                  گزارش مصرف <ArrowLeft />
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
                <ShieldCheck /> پروفایل‌ها
              </h2>
              <button className="soft" onClick={() => open("import")}>
                <FileUp /> افزودن پروفایل
              </button>
            </div>
            {Object.entries(d.profiles).map(([id, proto]) => (
              <div className="line" key={id}>
                <div className="identity">
                  <span className="square">
                    <Globe2 />
                  </span>
                  <div>
                    <strong>{profile(id)}</strong>
                    <small>{proto}</small>
                  </div>
                </div>
                {id === d.selected && (
                  <span className={"badge " + (connected ? "ok" : "amber")}>
                    {connected ? "فعال" : "انتخاب‌شده"}
                  </span>
                )}
                <div className="tools">
                  <button onClick={() => open("select", { id })}>
                    {id === d.selected ? "اتصال مجدد" : "انتخاب"}
                  </button>
                  {!["az", "de", "tr", d.selected].includes(id) && (
                    <button
                      className="danger icon"
                      aria-label="حذف"
                      onClick={() => open("removeProfile", { id })}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <p>
              تغییر پروفایل برای همهٔ دستگاه‌هایی است که از VPN استفاده می‌کنند.
              دامنه‌های ‎.ir با DNS گیت‌وی از مسیر مستقیم می‌گذرند.
            </p>
            {d.handshake > 0 && (
              <small>آخرین ارتباط WireGuard در {stamp(d.handshake)}</small>
            )}
          </section>
        )}
        {page === "wifi" && (
          <section className="box info">
            <div className="between">
              <h2>
                <Wifi />
                {d.ssid}
              </h2>
              <button onClick={() => open("wifi")}>
                <SlidersHorizontal /> ویرایش
              </button>
            </div>
            <div>
              باند فعال <b>{d.band === "a" ? "۵" : "۲٫۴"} گیگاهرتز</b>
            </div>
            <div>
              آدرس پنل کاربران <bdi>192.168.77.1</bdi>
            </div>
            <div>
              بازهٔ IP ثابت <bdi>192.168.77.2 – 199</bdi>
            </div>
            <div>
              بازهٔ موقت <bdi>192.168.77.200 – 249</bdi>
            </div>
          </section>
        )}
        {page === "proxy" && (
          <section className="box">
            <div className="between">
              <h2>
                <Route />
                پراکسی مشترک
              </h2>
              <button onClick={() => open("proxy")}>
                <Settings2 /> تنظیمات
              </button>
            </div>
            {d.proxy ? (
              <div className="line">
                <bdi>
                  {d.proxy.type} · {d.proxy.host}:{d.proxy.port}
                </bdi>
                <span>{d.proxyUp ? "سرویس روشن" : "سرویس خاموش"}</span>
              </div>
            ) : (
              <p className="empty">هنوز سروری ثبت نشده است.</p>
            )}
            <p>
              فقط ترافیک TCP دستگاه‌هایی که مسیر پراکسی دارند به سرور فرستاده
              می‌شود. UDP به‌جز DNS بسته است.
            </p>
          </section>
        )}
        {page === "events" && (
          <section className="box">
            <h2>
              <History /> آخرین تغییرات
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
                  <small>{stamp(time)}</small>
                </div>
              );
            })}
            {!d.events.length && <p>هنوز تغییری ثبت نشده است.</p>}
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
        <button className="icon" aria-label="بستن" onClick={close}>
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
  const [saving, setSaving] = useState(false);
  const initCapBytes = Number(r.cap || 0);
  const initIsGb = initCapBytes >= GB || initCapBytes === 0;
  const [capUnit, setCapUnit] = useState(initIsGb ? "GB" : "MB");
  const [capVal, setCapVal] = useState(
    initCapBytes
      ? String(
          Number(
            (initCapBytes / (initIsGb ? GB : MB)).toFixed(2),
          ),
        )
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
        if (body.config.size > 65000)
          return m.fail("حجم فایل باید کمتر از ۶۵ کیلوبایت باشد.");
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
          ? "برای دریافت IP جدید دوباره به وای‌فای وصل شوید."
          : "تغییرات ذخیره شد.",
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
              ? "مدیریت دستگاه"
              : "ثبت و بررسی دسترسی"
            : actions[op]
      }
      close={() => !saving && close()}
    >
      {op === "detail" ? (
        <>
          <Transfer item={r} />
          <Chart rows={[r]} time={d.time} />
          <h3>مقصدهای پرترافیک</h3>
          {top.map(([addr, v]) => (
            <div key={addr}>
              <div className="between">
                <bdi>{addr}</bdi>
                <Size v={v} />
              </div>
              <progress max={top[0][1] || 1} value={v} />
            </div>
          ))}
          {!top.length && <p>هنوز مقصدی ثبت نشده است.</p>}
          <small>
            آمار مقصد بر اساس IP است. مقصد نهایی پراکسی در این گزارش نیست.
          </small>
        </>
      ) : (
        <form onSubmit={submit}>
          {op === "device" && (
            <>
              <div className="fields">
                <Field
                  label="نام دستگاه"
                  dir="auto"
                  name="name"
                  defaultValue={r.name || ""}
                  maxLength="45"
                  required
                />
                <Field
                  label="آدرس MAC"
                  name="mac"
                  defaultValue={r.mac || ""}
                  readOnly={!!r.mac}
                  pattern="([a-fA-F0-9]{2}:){5}[a-fA-F0-9]{2}"
                  required
                  placeholder="00:00:00:00:00:00"
                />
                <Field
                  label="بخش آخر IP ثابت 192.168.77.x"
                  name="id"
                  defaultValue={suggestion}
                  readOnly={!!id}
                  type="number"
                  min="2"
                  max="199"
                  required
                />
                <label>
                  مسیر اینترنت
                  <select name="mode" defaultValue={r.mode || "off"}>
                    {Object.entries(modes)
                      .filter(([k]) => k !== "pending")
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  حجم مجاز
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
                      aria-label="واحد حجم"
                      value={capUnit}
                      onChange={(e) => setCapUnit(e.target.value)}
                    >
                      <option value="GB">گیگابایت</option>
                      <option value="MB">مگابایت</option>
                    </select>
                  </div>
                </label>
                <Field
                  label="سقف هر جهت (Mbps)"
                  name="speed"
                  type="number"
                  min="0"
                  max="1000"
                  defaultValue={r.speed || 0}
                  required
                />
              </div>
              <div className="presets" aria-label="سهمیه‌های آماده">
                {[
                  ["نامحدود", "0", "GB"],
                  ["۵۰۰ مگابایت", "500", "MB"],
                  ["۱ گیگابایت", "1", "GB"],
                  ["۵ گیگابایت", "5", "GB"],
                  ["۱۰ گیگابایت", "10", "GB"],
                  ["۵۰ گیگابایت", "50", "GB"],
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
                label="انقضای دسترسی به وقت محلی"
                name="until"
                type="datetime-local"
                defaultValue={local ? local.toISOString().slice(0, 16) : ""}
              />
              <p>
                صفر یعنی نامحدود. واحدها به‌صورت خودکار بین مگابایت و گیگابایت
                نمایش داده می‌شوند.
              </p>
              {id && (
                <div className="tools">
                  <button type="button" onClick={() => open("detail", r)}>
                    گزارش
                  </button>
                  <button type="button" onClick={() => open("reset", r)}>
                    صفر کردن مصرف
                  </button>
                  <button
                    className="danger"
                    type="button"
                    onClick={() => open("delete", r)}
                  >
                    حذف دستگاه
                  </button>
                </div>
              )}
            </>
          )}
          {op === "import" && (
            <>
              <Field
                label="شناسهٔ جدید با حروف کوچک لاتین"
                name="id"
                required
                pattern="[a-z][a-z0-9_]{0,17}"
                placeholder="مثلاً germany_vless"
              />
              <label>
                پروتکل
                <select
                  name="protocol"
                  value={importProto}
                  onChange={(e) => setImportProto(e.target.value)}
                >
                  <option value="singbox">
                    V2Ray / Xray / Sing-box (VLESS, VMess, Trojan, SS, Hysteria2,
                    TUIC)
                  </option>
                  <option value="wg">WireGuard (.conf)</option>
                  <option value="ovpn">OpenVPN (.ovpn)</option>
                </select>
              </label>
              {importProto === "singbox" ? (
                <>
                  <label>
                    لینک اشتراک‌گذاری یا JSON
                    <textarea
                      dir="ltr"
                      rows={5}
                      value={v2raw}
                      onChange={(e) => setV2raw(e.target.value)}
                      placeholder="vless://... یا vmess://... یا trojan://... یا ss://... یا hysteria2://... یا tuic://... یا JSON"
                      required
                    />
                  </label>
                  {v2preview && (
                    <div className="protoPreview">
                      <Link2 />
                      <span>پروتکل شناسایی‌شده:</span>
                      <span className="badge ok">{v2preview.label}</span>
                      <bdi>
                        {v2preview.outbound.server}:
                        {v2preview.outbound.server_port}
                      </bdi>
                    </div>
                  )}
                  {v2err && <p role="alert">{v2err}</p>}
                  <p>
                    لینک VLESS (شامل Reality)، VMess، Trojan، Shadowsocks،
                    Hysteria2، TUIC یا خروجی Sing-box JSON را مستقیم جای‌گذاری
                    کنید.
                  </p>
                </>
              ) : (
                <>
                  <Field
                    label="فایل پیکربندی"
                    type="file"
                    name="config"
                    accept={importProto === "wg" ? ".conf" : ".ovpn"}
                    required
                  />
                  <p>
                    از یک Peer و یک IPv4 همراه DNS برای WireGuard یا فایل
                    OpenVPN با گواهی داخلی استفاده کنید.
                  </p>
                </>
              )}
            </>
          )}
          {op === "proxy" && (
            <>
              <label>
                نوع اتصال
                <select name="type" defaultValue={p.type}>
                  <option value="socks5">SOCKS5</option>
                  <option value="http-connect">HTTP CONNECT</option>
                </select>
              </label>
              <Field
                label="آدرس IPv4 سرور"
                name="host"
                defaultValue={p.host}
                required
              />
              <Field
                label="پورت"
                name="port"
                type="number"
                min="1"
                max="65535"
                required
                defaultValue={p.port || 1080}
              />
              <Field name="user" label="نام کاربری اختیاری" />
              <Field
                name="pass"
                label="رمز پراکسی"
                type="password"
                autoComplete="new-password"
              />
              <p>برای تغییر، اطلاعات ورود را دوباره وارد کنید.</p>
            </>
          )}
          {op === "wifi" && (
            <>
              <Field
                label="نام وای‌فای"
                name="ssid"
                defaultValue={d.ssid}
                maxLength={32}
                required
              />
              <Field
                label="رمز جدید، برای حفظ رمز فعلی خالی بگذارید"
                type="password"
                name="pass"
                autoComplete="new-password"
                minLength={8}
                maxLength={63}
              />
              <label>
                باند فرکانسی
                <select name="band" defaultValue={d.band}>
                  <option value="bg">۲٫۴ گیگاهرتز</option>
                  <option value="a">۵ گیگاهرتز</option>
                </select>
              </label>
              <p>
                با تغییر شبکه، ارتباط وای‌فای قطع می‌شود. دوباره به شبکه متصل
                شوید.
              </p>
            </>
          )}
          {["select", "reset", "removeProfile", "delete"].includes(op) && (
            <p>
              {op === "select"
                ? "اتصال همهٔ کاربران VPN موقتاً قطع می‌شود. ادامه می‌دهید؟"
                : "این اقدام برگشت‌پذیر نیست. ادامه می‌دهید؟"}{" "}
              <b>{r.name || profile(id)}</b>
            </p>
          )}
          {m.error && <p role="alert">{m.error}</p>}
          <button className="primary" type="submit" disabled={saving}>
            {saving ? "در حال اعمال تغییرات…" : "تأیید و ذخیره"}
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
createRoot(document.getElementById("root")).render(<App />);
