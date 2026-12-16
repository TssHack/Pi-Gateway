import { useEffect, useRef, useState, useMemo } from "react";
import {
  RefreshCw,
  Pause,
  Play,
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  WifiOff,
} from "lucide-react";
import { dict, getLang, useLang } from "./i18n";

export const MB = 1_000_000;
export const GB = 1_000_000_000;

export const fa = (x, d = 0, lang = getLang()) =>
  Number(x).toLocaleString(lang === "en" ? "en-US" : "fa-IR", {
    maximumFractionDigits: d,
  });

export const stamp = (ts, full = true, lang = getLang()) =>
  new Date(ts * 1000).toLocaleString(lang === "en" ? "en-US" : "fa-IR", {
    ...(full && { dateStyle: "short" }),
    timeStyle: "short",
  });

export const total = (d) => (d.rx || 0) + (d.tx || 0);

export const profile = (k, lang = getLang()) =>
  dict[lang]?.profiles?.[k] || k;

export const status = (d, time) =>
  !d.mode || d.mode === "pending"
    ? "pending"
    : d.mode === "off"
      ? "off"
      : d.until && d.until <= time
        ? "expired"
        : d.exhausted || (d.cap && total(d) >= d.cap)
          ? "spent"
          : d.mode;

export const getLabels = (t) => ({
  ...t.modes,
  expired: t.expired,
  spent: t.spent,
});

export function Size({ v = 0 }) {
  const { lang, t } = useLang();
  let n = Number(v) || 0,
    i = 0;
  while (n >= 1000 && i < 4) {
    i++;
    n /= 1000;
  }
  const digits = i === 0 ? 0 : n >= 100 ? 0 : n >= 10 ? 1 : 2;
  return (
    <span className="size">
      {fa(n, digits, lang)} <span>{t.units[i]}</span>
    </span>
  );
}

export function DeveloperCredit({ compact = false }) {
  const { t } = useLang();
  return (
    <div className={"devCredit" + (compact ? " compact" : "")}>
      <span>{t.developer}</span>
      <a
        href="https://github.com/TssHack"
        target="_blank"
        rel="noopener noreferrer"
        dir="ltr"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .5z" />
        </svg>
        Ehsan Fazli (@TssHack)
      </a>
    </div>
  );
}

export function Brand() {
  return (
    <div className="brand" dir="ltr">
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <rect width="42" height="42" rx="14" fill="#7055f5" />
        <g fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round">
          <path d="M8 16q13-12 26 0M12 21q9-8 18 0M17 26q4-4 8 0" />
        </g>
        <circle cx="21" cy="31" r="2.1" fill="#93fbec" />
      </svg>
      Pi Gateway
    </div>
  );
}

export async function post(url, body = {}) {
  const t = dict[getLang()];
  const res = await fetch(url, {
    method: "POST",
    headers: { "X-Pi": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(58000),
  });
  if (res.status === 401) throw new Error("auth");
  if (res.status === 429) throw new Error(t.err429);
  if (!res.ok) throw new Error(t.errConn);
  const value = await res.json();
  if (value.error) throw new Error(value.error);
  return value;
}

export function useData(url) {
  const [data, set] = useState(null),
    [busy, wait] = useState(false),
    [paused, pause] = useState(false),
    [error, fail] = useState(""),
    [denied, deny] = useState(false);
  const active = useRef(false);
  async function refresh(req = { op: "state" }, target = url) {
    if (active.current) return false;
    active.current = true;
    wait(true);
    try {
      let next = await post(target, req);
      if (target === "/logout") {
        set(null);
        deny(true);
        return true;
      }
      if (target === "/login") next = await post(url, { op: "state" });
      set(next);
      fail("");
      deny(false);
      return true;
    } catch (e) {
      const t = dict[getLang()];
      if (e.message === "auth") {
        set(null);
        deny(true);
        fail(target === "/login" ? t.errAuth : "");
      } else
        fail(
          e.name === "TypeError" || e.name === "TimeoutError"
            ? t.errNet
            : e.message,
        );
      return false;
    } finally {
      active.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (denied || paused) return;
    const tick = () => {
      if (!document.hidden && !document.querySelector("dialog[open]"))
        refresh();
    };
    const id = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [denied, paused]);
  return { data, busy, error, denied, refresh, paused, pause, fail };
}

export function Sync({ model: m }) {
  const { lang, t } = useLang();
  return (
    <div className="sync">
      <small>
        {m.error ? t.lastReceived : m.paused ? t.pausedSync : t.updatedAt}{" "}
        {stamp(m.data.time, false, lang)}
      </small>
      <button
        className="icon"
        aria-label={m.paused ? t.resumeSync : t.pauseSync}
        title={m.paused ? t.resume : t.pauseAuto}
        onClick={() => m.pause(!m.paused)}
      >
        {m.paused ? <Play /> : <Pause />}
      </button>
      <button
        className="icon"
        aria-label={t.refresh}
        disabled={m.busy}
        onClick={() => m.refresh()}
      >
        <RefreshCw className={m.busy ? "spin" : ""} />
      </button>
    </div>
  );
}

export function Waiting({ model: m }) {
  const { t } = useLang();
  return (
    <div className="waiting">
      <Brand />
      {m.error ? (
        <>
          <WifiOff />
          <p>{m.error}</p>
          <button className="primary" onClick={() => m.refresh()}>
            {t.retry}
          </button>
        </>
      ) : (
        <RefreshCw className="spin" />
      )}
    </div>
  );
}

export function Orbit() {
  return useMemo(
    () => (
      <svg viewBox="0 0 560 500" className="orbit" aria-hidden="true">
        <defs>
          <linearGradient id="sv" x1="0%" y1="0%" x2="95%" y2="100%">
            <stop stopColor="#92fffc" />
            <stop offset=".35" stopColor="#9385ff" />
            <stop offset=".7" stopColor="#9761ff" />
            <stop offset="1" stopColor="#ff93d6" />
          </linearGradient>
          <radialGradient id="bead" cx=".28" cy=".2" r=".8">
            <stop stopColor="white" />
            <stop offset=".3" stopColor="#c8fff7" />
            <stop offset="1" stopColor="#48ceca" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="#a294fc" opacity=".22">
          <circle cx="280" cy="250" r="223" strokeDasharray="2 7" />
          <circle cx="280" cy="250" r="191" />
          <ellipse
            cx="280"
            cy="250"
            rx="285"
            ry="76"
            transform="rotate(-27 280 250)"
          />
        </g>
        <g
          transform="translate(280 250) rotate(-30) scale(1 .86)"
          fill="none"
          stroke="url(#sv)"
        >
          {Array.from({ length: 132 }, (_, i) => (
            <ellipse
              key={i}
              cx="133"
              cy="0"
              rx="78"
              ry="102"
              transform={
                "rotate(" +
                (i * 360) / 132 +
                ") translate(133 0) rotate(" +
                (i * 540) / 132 +
                ") translate(-133 0)"
              }
              opacity=".69"
              strokeWidth="1.25"
            />
          ))}
        </g>
        <circle cx="389" cy="56" r="10" fill="url(#bead)" />
        <circle cx="56" cy="396" r="5" fill="#ffa1cb" />
        <circle cx="280" cy="250" r="24" fill="url(#bead)" />
      </svg>
    ),
    [],
  );
}

export function Transfer({ item }) {
  const { t } = useLang();
  return (
    <div className="transfer">
      {[
        ["rx", t.download, ArrowDownLeft],
        ["tx", t.upload, ArrowUpRight],
      ].map(([k, label, I]) => (
        <div key={k}>
          <span className={"square " + k}>
            <I />
          </span>
          <div>
            <small>{label}</small>
            <strong>
              <Size v={item[k]} />
            </strong>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Chart({ rows, time }) {
  const { lang, t } = useLang();
  const [period, choose] = useState(24),
    [hover, point] = useState(null);
  const step = period === 24 ? 1 : 24,
    parts = period / step,
    now = Math.floor(time / 3600);
  const values = Array.from({ length: parts }, (_, i) => {
    let b = 0,
      ts = now - (parts - 1 - i) * step;
    for (let j = 0; j < step; j++)
      for (const r of rows) b += r.hours?.[ts - j] || 0;
    return { b, t: ts * 3600 };
  });
  const sum = values.reduce((a, v) => a + v.b, 0),
    max = Math.max(1, ...values.map((v) => v.b));
  const axisPoints = lang === "en" ? [0, 0.25, 0.5, 0.75, 1] : [1, 0.75, 0.5, 0.25, 0];
  return (
    <section className="box chart">
      <div className="between">
        <h2>
          <ChartNoAxesCombined /> {t.usageTrend}
        </h2>
        <div className="tabs">
          {[
            [24, t.h24],
            [168, t.d7],
            [720, t.d30],
          ].map(([n, k]) => (
            <button
              key={n}
              aria-pressed={period === n}
              onClick={() => {
                choose(n);
                point(null);
              }}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="summary">
        <strong>
          <Size v={hover?.b ?? sum} />
        </strong>
        <small>{hover ? stamp(hover.t, true, lang) : t.totalDlUl}</small>
      </div>
      <div className="plot" dir="ltr" onPointerLeave={() => point(null)}>
        {values.map((v) => (
          <button
            key={v.t}
            aria-label={
              stamp(v.t, true, lang) + ", " + fa(v.b, 0, lang) + " " + t.bytesUnit
            }
            onMouseEnter={() => point(v)}
            onClick={() => point(v)}
            onFocus={() => point(v)}
            onBlur={() => point(null)}
          >
            <i
              className={v.b ? "" : "zero"}
              style={{ height: (v.b / max) * 100 + "%" }}
            />
          </button>
        ))}
        {!sum && <span className="noData">{t.noUsageYet}</span>}
      </div>
      <div className="axis">
        {axisPoints.map((p) => (
          <span key={p}>
            {p === 1
              ? t.now
              : period === 24
                ? stamp(values[Math.floor(p * (parts - 1))].t, false, lang)
                : new Date(
                    values[Math.floor(p * (parts - 1))].t * 1000,
                  ).toLocaleDateString(lang === "en" ? "en-US" : "fa-IR", {
                    month: "numeric",
                    day: "numeric",
                  })}
          </span>
        ))}
      </div>
    </section>
  );
}
