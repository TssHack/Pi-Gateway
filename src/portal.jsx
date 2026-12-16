import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  MonitorSmartphone,
  CalendarClock,
  Wifi,
  Globe2,
  LockKeyhole,
  Clock3,
  Gauge,
  Route,
  ShieldCheck,
  Send,
  CheckCircle2,
  UserRound,
  MessageSquare,
  Power,
  Activity,
  SlidersHorizontal,
  AlertTriangle,
} from "lucide-react";
import {
  fa,
  stamp,
  total,
  Size,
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
import { LangProvider, LangToggle, ThemeToggle, useLang } from "./i18n";

function Dial({ d }) {
  const { lang, t } = useLang();
  const left = d.exhausted ? 0 : Math.max(0, d.cap - total(d)),
    p = d.cap ? left / d.cap : 1;
  return (
    <div className="dial">
      <svg viewBox="0 0 320 282" aria-hidden="true">
        <defs>
          <linearGradient id="arc">
            <stop stopColor="#fa9adc" />
            <stop offset=".46" stopColor="#ab91ff" />
            <stop offset="1" stopColor="#73f5df" />
          </linearGradient>
        </defs>
        <g fill="none" strokeLinecap="round" transform="rotate(138 160 160)">
          <circle
            cx="160"
            cy="160"
            r="127"
            pathLength="360"
            stroke="#ffffff1f"
            strokeWidth="17"
            strokeDasharray="264 360"
          />
          {p > 0 && (
            <circle
              cx="160"
              cy="160"
              r="127"
              pathLength="360"
              stroke={p < 0.1 ? "#ff9b83" : "url(#arc)"}
              strokeWidth="17"
              strokeDasharray={p * 264 + " 360"}
            />
          )}
          {Array.from({ length: 67 }, (_, i) => (
            <path
              key={i}
              d={i % 6 ? "M304 160h4" : "M302 160h8"}
              stroke="#ddd9ff88"
              strokeWidth="1.5"
              transform={"rotate(" + i * 4 + " 160 160)"}
            />
          ))}
        </g>
      </svg>
      <div>
        <small>{t.remainingQuota}</small>
        <strong>{d.cap ? <Size v={left} /> : t.unlimited}</strong>
        <span>
          {d.cap ? (
            <>
              {t.ofTotal} <Size v={d.cap} />
            </>
          ) : (
            t.noLimit
          )}
        </span>
      </div>
      <div className="dialFoot">
        {d.cap ? (
          fa(100 * p, 1, lang) + t.pctRemaining
        ) : (
          <ShieldCheck />
        )}
      </div>
    </div>
  );
}

function AccessRequestForm({ d, model, renewal = false }) {
  const { lang, t } = useLang();
  const [editing, setEditing] = useState(!d.requested);
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = String(form.get("name") || "").trim();
    const note = String(form.get("note") || "").trim();
    if (!name) return;
    setSending(true);
    const ok = await model.refresh({ name, note }, "/request");
    setSending(false);
    if (ok) setEditing(false);
  };

  if (d.requested && !editing) {
    return (
      <div className="reqDone">
        <div className="reqDoneHead">
          <CheckCircle2 />
          <strong>{t.reqSubmitted}</strong>
        </div>
        <p>
          {t.reqSubmittedBody} <b>{d.requestName}</b>
          {d.requestNote ? ` («${d.requestNote}»)` : ""} {t.reqSubmittedTail}
        </p>
        <div className="reqDoneFoot">
          {d.requestTime > 0 && (
            <small>
              {t.submittedAt} {stamp(d.requestTime, true, lang)}
            </small>
          )}
          <button
            type="button"
            className="ghostBtn"
            onClick={() => setEditing(true)}
          >
            {t.editReq}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="reqForm" onSubmit={submit}>
      <div className="reqFields">
        <label>
          <span>
            <UserRound /> {t.yourName}
          </span>
          <input
            name="name"
            defaultValue={d.requestName || d.name || ""}
            placeholder={t.namePlaceholder}
            maxLength={50}
            required
          />
        </label>
        <label>
          <span>
            <MessageSquare /> {t.optionalNote}
          </span>
          <input
            name="note"
            defaultValue={d.requestNote || ""}
            placeholder={
              renewal ? t.noteRenewPlaceholder : t.noteNewPlaceholder
            }
            maxLength={120}
          />
        </label>
      </div>
      <div className="reqActions">
        <button className="primary" type="submit" disabled={sending}>
          <Send />
          {sending
            ? t.sending
            : renewal
              ? t.sendRenewReq
              : t.sendAccessReq}
        </button>
        {d.requested && (
          <button
            type="button"
            className="ghostBtn"
            onClick={() => setEditing(false)}
          >
            {t.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

function PortalControls({ d, model }) {
  const { lang, t } = useLang();
  const [busyKey, setBusyKey] = useState("");

  if (!d.selfControl) return null;
  const vpnList = d.vpnList || [];

  const sendCtrl = async (key, payload) => {
    setBusyKey(key);
    await model.refresh(payload, "/control");
    setBusyKey("");
  };

  const modeChoices = [
    ["vpn", t.modes.vpn, ShieldCheck],
    ["direct", t.modes.direct, Globe2],
    ...(d.hasProxy ? [["proxy", t.modes.proxy, Route]] : []),
    ["off", t.portalTurnOff, Power],
  ];

  return (
    <section className="box portalCtrl">
      <div className="between">
        <h2>
          <SlidersHorizontal /> {t.portalControlTitle}
        </h2>
        {d.tunnelPing !== undefined && d.mode === "vpn" && (
          <span
            className={
              "badge " +
              (d.tunnelPing < 0
                ? "err"
                : d.tunnelPing < 120
                  ? "ok"
                  : d.tunnelPing < 300
                    ? "amber"
                    : "err")
            }
          >
            {d.tunnelPing < 0 ? (
              t.timeout
            ) : (
              <bdi>
                {fa(d.tunnelPing, 0, lang)} {t.msUnit}
              </bdi>
            )}
          </span>
        )}
      </div>

      {d.failover === 1 && d.mode === "vpn" && (
        <div className="failoverAlert" style={{ marginTop: 12 }}>
          <AlertTriangle />
          <span>{t.portalFailoverNote}</span>
        </div>
      )}

      <div className="modeGrid">
        {modeChoices.map(([key, lbl, Icon]) => (
          <button
            key={key}
            type="button"
            className={"modeTile" + (d.mode === key ? " active" : "")}
            disabled={!!busyKey}
            onClick={() => sendCtrl("mode_" + key, { action: "mode", mode: key })}
          >
            <Icon />
            <span>{lbl}</span>
          </button>
        ))}
      </div>

      {d.mode === "vpn" && vpnList.length > 0 && (
        <div className="portalServers">
          <div className="between">
            <h3>{t.portalServersTitle}</h3>
            <button
              type="button"
              className="soft"
              disabled={!!busyKey}
              onClick={() => sendCtrl("ping_all", { action: "ping", id: "_all" })}
            >
              <Activity className={busyKey === "ping_all" ? "spin" : ""} />
              {t.pingAll}
            </button>
          </div>
          <div className="serverCards">
            {vpnList.map((srv) => {
              const isSelected = srv.id === d.selectedVpn;
              const p = srv.ping;
              const pingCls =
                p === undefined
                  ? ""
                  : p < 0
                    ? "err"
                    : p < 120
                      ? "ok"
                      : p < 300
                        ? "amber"
                        : "err";
              return (
                <div
                  key={srv.id}
                  className={"serverCard" + (isSelected ? " active" : "")}
                >
                  <div>
                    <strong>{srv.name || profile(srv.id, lang)}</strong>
                    <small>{srv.proto}</small>
                  </div>
                  <div className="tools">
                    {p !== undefined && (
                      <span className={"badge " + pingCls}>
                        {p < 0 ? (
                          t.timeout
                        ) : (
                          <bdi>
                            {fa(p, 0, lang)} {t.msUnit}
                          </bdi>
                        )}
                      </span>
                    )}
                    <button
                      type="button"
                      className={isSelected ? "soft" : "primary"}
                      disabled={!!busyKey}
                      onClick={() =>
                        sendCtrl("vpn_" + srv.id, {
                          action: "selectVpn",
                          id: srv.id,
                        })
                      }
                    >
                      {busyKey === "vpn_" + srv.id
                        ? t.saving
                        : isSelected
                          ? t.portalServerActive
                          : t.portalSwitchBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function Portal() {
  const { lang, t } = useLang();
  const model = useData("/me"),
    d = model.data;
  if (!d) return <Waiting model={model} />;
  const st = status(d, d.time),
    pending = st === "pending",
    active = ["vpn", "direct", "proxy"].includes(st),
    labels = getLabels(t);
  return (
    <main className="personal">
      <header>
        <Brand />
        <div className="tools">
          <ThemeToggle />
          <LangToggle />
          <Sync model={model} />
        </div>
      </header>
      {model.error && <p role="alert">{model.error}</p>}
      <div className="pageTitle">
        <div>
          <small>
            <Wifi /> <bdi>{d.ssid}</bdi>
          </small>
          <h1>{t.myInternet}</h1>
        </div>
        <span className={"badge " + (active && d.ready ? "ok" : "amber")}>
          {active ? (d.ready ? t.internetActive : t.checkingConn) : labels[st]}
        </span>
      </div>
      <section className={"quota " + (pending ? "pending" : "")}>
        <div className="quotaText">
          {pending ? (
            <>
              <span className="glassIcon">
                <Clock3 />
              </span>
              <h2>{t.waitingApproval}</h2>
              <p>{t.pendingDesc}</p>
              <AccessRequestForm d={d} model={model} />
              <div className="address">
                {t.deviceAddr} <bdi>{d.ip}</bdi>
              </div>
            </>
          ) : (
            <>
              <div className="deviceHeading">
                <MonitorSmartphone />
                {d.name}
              </div>
              <small>{t.usedQuota}</small>
              <strong className="used">
                <Size v={total(d)} />
              </strong>
              <Transfer item={d} />
            </>
          )}
        </div>
        {pending ? <Orbit /> : <Dial d={d} />}
      </section>
      {!pending && st !== "spent" && st !== "expired" && (
        <PortalControls d={d} model={model} />
      )}
      {!pending && !active && !(st === "off" && d.selfControl) && (
        <section className="box renewBox">
          <p className="notice">
            {st === "spent"
              ? t.quotaExhaustedMsg
              : st === "off"
                ? t.blockedMsg
                : t.expiredMsg}{" "}
            {t.canRequestRenew}
          </p>
          <AccessRequestForm d={d} model={model} renewal />
        </section>
      )}
      <div className={"portalGrid " + (pending ? "single" : "")}>
        {!pending && <Chart rows={[d]} time={d.time} />}
        <section className="box info">
          <h2>
            <Wifi /> {t.connDetails}
          </h2>
          {[
            [Globe2, t.deviceAddr, d.ip],
            [Wifi, t.wifiBand, d.band === "a" ? t.band5 : t.band24],
            ...(pending
              ? []
              : [
                  [Route, t.internetRoute, labels[d.mode]],
                  [
                    Gauge,
                    t.speedLimit,
                    d.speed
                      ? fa(d.speed, 0, lang) + " " + t.mbpsUnit
                      : t.unlimited,
                  ],
                  [
                    CalendarClock,
                    t.accessExpiry,
                    d.until ? stamp(d.until, true, lang) : t.noExpiry,
                  ],
                ]),
          ].map(([Icon, k, v]) => (
            <div key={k}>
              <span>
                <Icon />
                {k}
              </span>
              <bdi>{v}</bdi>
            </div>
          ))}
        </section>
      </div>
      <footer className="portalFoot">
        <div className="footNote">
          <LockKeyhole /> {t.privacyNote}
        </div>
        <DeveloperCredit />
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <LangProvider page="portal">
    <Portal />
  </LangProvider>,
);
