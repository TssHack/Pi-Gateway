import { useState } from "react";
import {
  Cpu,
  Thermometer,
  MemoryStick,
  HardDrive,
  Power,
  RotateCcw,
  RefreshCw,
  Server,
  Clock,
  Activity,
} from "lucide-react";
import { fa, Size } from "./shared";
import { useLang } from "./i18n";

export function formatUptime(sec, lang, t) {
  const s = Math.max(0, Number(sec) || 0);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts = [];
  if (d > 0) parts.push(`${fa(d, 0, lang)} ${t.days}`);
  if (h > 0 || d > 0) parts.push(`${fa(h, 0, lang)} ${t.hoursUnit}`);
  parts.push(`${fa(m, 0, lang)} ${t.minsUnit}`);
  return parts.join(" ");
}

export function SystemStrip({ sys }) {
  const { lang, t } = useLang();
  if (!sys) return null;
  const tempC = (sys.temp || 0) / 10;
  const ramPct = sys.memTotal ? Math.round((sys.memUsed / sys.memTotal) * 100) : 0;
  const diskPct = sys.diskTotal ? Math.round((sys.diskUsed / sys.diskTotal) * 100) : 0;
  const tempCls = tempC >= 75 ? "err" : tempC >= 60 ? "amber" : "ok";
  return (
    <a href="#system" className="sysStrip box">
      <div className="sysMetric">
        <Cpu />
        <span>{t.cpuUsage}</span>
        <strong>{fa(sys.cpu || 0, 0, lang)}%</strong>
      </div>
      <div className="sysMetric">
        <Thermometer />
        <span>{t.cpuTemp}</span>
        <strong className={"tempVal " + tempCls}>
          <bdi>{fa(tempC, 1, lang)}°C</bdi>
        </strong>
      </div>
      <div className="sysMetric">
        <MemoryStick />
        <span>{t.ramUsage}</span>
        <strong>{fa(ramPct, 0, lang)}%</strong>
      </div>
      <div className="sysMetric">
        <HardDrive />
        <span>{t.diskUsage}</span>
        <strong>{fa(diskPct, 0, lang)}%</strong>
      </div>
      <div className="sysMetric">
        <Clock />
        <span>{t.uptimeLabel}</span>
        <strong>{formatUptime(sys.uptime, lang, t)}</strong>
      </div>
    </a>
  );
}

export function SystemPage({ data: d, m, note }) {
  const { lang, t } = useLang();
  const [confirmCmd, setConfirmCmd] = useState(null);
  const [running, setRunning] = useState(false);
  const sys = d.sys || {};
  const tempC = (sys.temp || 0) / 10;
  const ramPct = sys.memTotal ? Math.round((sys.memUsed / sys.memTotal) * 100) : 0;
  const diskPct = sys.diskTotal ? Math.round((sys.diskUsed / sys.diskTotal) * 100) : 0;
  const tempCls = tempC >= 75 ? "err" : tempC >= 60 ? "amber" : "ok";

  const execute = async (cmd) => {
    setRunning(true);
    const ok = await m.refresh({ op: "sys", cmd });
    setRunning(false);
    setConfirmCmd(null);
    if (ok) note(t.sysCmdSent);
  };

  return (
    <div className="sysStack">
      <div className="sysCards">
        <section className="box metricCard">
          <div className="between">
            <span className="square">
              <Cpu />
            </span>
            <span className="badge purple">{fa(sys.cpu || 0, 0, lang)}%</span>
          </div>
          <h3>{t.cpuUsage}</h3>
          <progress value={sys.cpu || 0} max={100} />
          <small>
            {t.loadAvgLabel}: <bdi>{sys.load || "—"}</bdi>
          </small>
        </section>

        <section className="box metricCard">
          <div className="between">
            <span className="square">
              <Thermometer />
            </span>
            <span className={"badge " + tempCls}>
              <bdi>{fa(tempC, 1, lang)}°C</bdi>
            </span>
          </div>
          <h3>{t.cpuTemp}</h3>
          <progress value={Math.min(100, tempC)} max={100} />
          <small>{t.uptimeLabel}: {formatUptime(sys.uptime, lang, t)}</small>
        </section>

        <section className="box metricCard">
          <div className="between">
            <span className="square">
              <MemoryStick />
            </span>
            <span className="badge ok">{fa(ramPct, 0, lang)}%</span>
          </div>
          <h3>{t.ramUsage}</h3>
          <progress value={sys.memUsed || 0} max={sys.memTotal || 1} />
          <small>
            <Size v={sys.memUsed || 0} /> / <Size v={sys.memTotal || 0} />
          </small>
        </section>

        <section className="box metricCard">
          <div className="between">
            <span className="square">
              <HardDrive />
            </span>
            <span className={"badge " + (diskPct > 85 ? "err" : "ok")}>
              {fa(diskPct, 0, lang)}%
            </span>
          </div>
          <h3>{t.diskUsage}</h3>
          <progress value={sys.diskUsed || 0} max={sys.diskTotal || 1} />
          <small>
            <Size v={sys.diskUsed || 0} /> / <Size v={sys.diskTotal || 0} />
          </small>
        </section>
      </div>

      <div className="overview">
        <section className="box info">
          <h2>
            <Server /> {t.modelLabel}
          </h2>
          <div>
            <span>{t.modelLabel}</span>
            <bdi>{sys.model || "Raspberry Pi"}</bdi>
          </div>
          <div>
            <span>{t.hostnameLabel}</span>
            <bdi>{sys.host || "pi-gateway"}</bdi>
          </div>
          <div>
            <span>{t.uptimeLabel}</span>
            <strong>{formatUptime(sys.uptime, lang, t)}</strong>
          </div>
          <div>
            <span>{t.loadAvgLabel}</span>
            <bdi>{sys.load || "—"}</bdi>
          </div>
        </section>

        <section className="box info">
          <h2>
            <Activity /> {t.servicesTitle}
          </h2>
          {[
            ["pi-gateway (VPN / DNS)", sys.gwUp],
            ["pi-guard (Firewall)", sys.guardUp],
            ["pi-panel (Web / API)", 1],
            ["pi-upstream (Proxy)", d.proxyUp],
          ].map(([name, up]) => (
            <div key={name}>
              <span dir="ltr">{name}</span>
              <span className={"badge " + (up ? "ok" : "gray")}>
                {up ? t.serviceOn : t.serviceOff}
              </span>
            </div>
          ))}
        </section>
      </div>

      <section className="box">
        <h2>
          <Power /> {t.powerControls}
        </h2>
        <div className="powerGrid">
          <button
            type="button"
            className="soft"
            onClick={() =>
              setConfirmCmd({
                cmd: "restartGateway",
                title: t.restartGatewayBtn,
                msg: t.confirmRestartGw,
              })
            }
          >
            <RefreshCw /> {t.restartGatewayBtn}
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmCmd({
                cmd: "restartPanel",
                title: t.restartPanelBtn,
                msg: t.confirmRestartGw,
              })
            }
          >
            <RefreshCw /> {t.restartPanelBtn}
          </button>
          <button
            type="button"
            className="danger"
            onClick={() =>
              setConfirmCmd({
                cmd: "reboot",
                title: t.rebootPiBtn,
                msg: t.confirmReboot,
              })
            }
          >
            <RotateCcw /> {t.rebootPiBtn}
          </button>
          <button
            type="button"
            className="danger"
            onClick={() =>
              setConfirmCmd({
                cmd: "poweroff",
                title: t.shutdownPiBtn,
                msg: t.confirmShutdown,
              })
            }
          >
            <Power /> {t.shutdownPiBtn}
          </button>
        </div>
      </section>

      {confirmCmd && (
        <dialog open className="subDialog" aria-label={confirmCmd.title}>
          <div className="between popTitle">
            <h2>{confirmCmd.title}</h2>
          </div>
          <p>{confirmCmd.msg}</p>
          <div className="tools" style={{ marginTop: 18 }}>
            <button
              type="button"
              className="primary"
              disabled={running}
              onClick={() => execute(confirmCmd.cmd)}
            >
              {running ? t.saving : t.confirmSave}
            </button>
            <button
              type="button"
              disabled={running}
              onClick={() => setConfirmCmd(null)}
            >
              {t.cancel}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
