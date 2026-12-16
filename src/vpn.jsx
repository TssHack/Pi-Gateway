import { useState, useEffect } from "react";
import {
  ShieldCheck,
  FileUp,
  Globe2,
  Trash2,
  Activity,
  RefreshCw,
  Rss,
  Plus,
  X,
  AlertTriangle,
  Zap,
  ShieldOff,
  Check,
} from "lucide-react";
import { fa, stamp, Size, profile, post, Orbit } from "./shared";
import { useLang } from "./i18n";
import { parseSubscriptionBody } from "./v2ray";

function PingBadge({ info }) {
  const { lang, t } = useLang();
  if (!info || info.ms === undefined) return null;
  if (info.ms < 0)
    return <span className="badge err">{t.timeout}</span>;
  const cls = info.ms < 120 ? "ok" : info.ms < 300 ? "amber" : "err";
  return (
    <span className={"badge " + cls}>
      <bdi>
        {fa(info.ms, 0, lang)} {t.msUnit}
      </bdi>
    </span>
  );
}

function SubModal({ close, initial = null, data, m, note }) {
  const { lang, t } = useLang();
  const [name, setName] = useState(initial?.name || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [fetching, setFetching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(new Set());

  const fetchSub = async (e) => {
    e.preventDefault();
    setErr("");
    setFetching(true);
    try {
      const res = await post("/api", { op: "fetchSub", url: url.trim() });
      const nodes = parseSubscriptionBody(res.body);
      setResult({ ...res, nodes });
      if (!name.trim() && res.title) setName(res.title);
      setSelectedIdx(new Set(nodes.slice(0, 12).map((_, i) => i)));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setFetching(false);
    }
  };

  const toggleNode = (i) => {
    const next = new Set(selectedIdx);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setSelectedIdx(next);
  };

  const saveAndImport = async () => {
    setErr("");
    setImporting(true);
    try {
      const baseSlug =
        initial?.id ||
        (name || "sub")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^[^a-z]+/, "s_")
          .slice(0, 12) ||
        "sub_" + (Date.now() % 10000);
      const existingIds = new Set(Object.keys(data.profiles || {}));
      let imported = 0;
      for (const idx of selectedIdx) {
        const node = result.nodes[idx];
        if (!node) continue;
        let pid = `${baseSlug.slice(0, 12)}_${idx + 1}`;
        let tries = 1;
        while (existingIds.has(pid) && tries < 50) {
          pid = `${baseSlug.slice(0, 10)}_${idx + 1}_${tries++}`;
        }
        if (existingIds.has(pid)) continue;
        const ok = await m.refresh({
          op: "import",
          id: pid,
          protocol: "singbox",
          label: (node.remark || `${node.label} ${node.server}`).slice(0, 75),
          config: JSON.stringify(node.outbound),
        });
        if (ok) {
          existingIds.add(pid);
          imported++;
        }
      }
      const subOk = await m.refresh({
        op: "saveSub",
        id: baseSlug,
        name: name.trim() || baseSlug,
        url: url.trim(),
        upload: result.upload || 0,
        download: result.download || 0,
        total: result.total || 0,
        expire: result.expire || 0,
        count: result.nodes.length || imported,
      });
      if (subOk) {
        note(t.subSaved);
        close();
      }
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <dialog
      open
      className="subDialog"
      aria-label={t.addSub}
      onCancel={(e) => {
        e.preventDefault();
        if (!importing && !fetching) close();
      }}
    >
      <div className="between popTitle">
        <h2>
          <Rss /> {t.addSub}
        </h2>
        <button
          type="button"
          className="icon"
          aria-label={t.close}
          onClick={() => !importing && !fetching && close()}
        >
          <X />
        </button>
      </div>
      <form onSubmit={fetchSub}>
        <label>
          {t.subName}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.subNamePlaceholder}
            maxLength={60}
            required
          />
        </label>
        <label>
          {t.subUrl}
          <input
            dir="ltr"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/sub/..."
            required
          />
        </label>
        <button className="soft" type="submit" disabled={fetching || importing}>
          <RefreshCw className={fetching ? "spin" : ""} />
          {fetching ? t.fetchingSub : t.fetchSubBtn}
        </button>
      </form>
      {err && <p role="alert">{err}</p>}
      {result && (
        <div className="subPreview">
          <div className="between">
            <strong>
              {fa(result.nodes.length, 0, lang)} {t.nodesFound}
            </strong>
            {result.total > 0 && (
              <small>
                <Size v={(result.upload || 0) + (result.download || 0)} /> /{" "}
                <Size v={result.total} />
              </small>
            )}
          </div>
          {result.nodes.length > 0 && (
            <div className="nodeList">
              {result.nodes.map((node, i) => (
                <label className="nodeItem" key={i}>
                  <input
                    type="checkbox"
                    checked={selectedIdx.has(i)}
                    onChange={() => toggleNode(i)}
                  />
                  <div className="nodeMeta">
                    <strong>{node.remark || node.server}</strong>
                    <small dir="ltr">
                      {node.label} · {node.server}:{node.port}
                    </small>
                  </div>
                </label>
              ))}
            </div>
          )}
          <button
            type="button"
            className="primary"
            disabled={importing}
            onClick={saveAndImport}
          >
            <Check />
            {importing
              ? t.saving
              : `${t.importSelected} (${fa(selectedIdx.size, 0, lang)})`}
          </button>
        </div>
      )}
    </dialog>
  );
}

export function VpnPage({ data: d, connected, open, m, note }) {
  const { lang, t } = useLang();
  const [pinging, setPinging] = useState("");
  const [subModal, setSubModal] = useState(null);
  const [savingBypass, setSavingBypass] = useState(false);

  const bypassData = d.bypass || { domains: ["ir"], ips: [] };
  const [domains, setDomains] = useState(bypassData.domains || ["ir"]);
  const [ips, setIps] = useState(bypassData.ips || []);
  const [newDomain, setNewDomain] = useState("");
  const [newIp, setNewIp] = useState("");

  useEffect(() => {
    setDomains(d.bypass?.domains || ["ir"]);
    setIps(d.bypass?.ips || []);
  }, [JSON.stringify(d.bypass)]);

  const vs = d.vpnSettings || { autoDirect: 1, failoverActive: 0 };
  const pings = d.pings || {};
  const subs = Object.entries(d.subscriptions || {});
  const displayName = (id) =>
    d.profileNames?.[id] || profile(id, lang);

  const runPing = async (id) => {
    setPinging(id);
    await m.refresh({ op: "ping", id });
    setPinging("");
  };

  const toggleAutoDirect = async () => {
    const ok = await m.refresh({
      op: "vpnSettings",
      autoDirect: vs.autoDirect ? 0 : 1,
    });
    if (ok) note(t.savedToast);
  };

  const addDomain = () => {
    const clean = newDomain.trim().toLowerCase().replace(/^\.+/, "");
    if (!clean || domains.includes(clean)) return;
    setDomains([...domains, clean]);
    setNewDomain("");
  };

  const addIp = () => {
    const clean = newIp.trim();
    if (!clean || ips.includes(clean)) return;
    setIps([...ips, clean]);
    setNewIp("");
  };

  const saveBypass = async () => {
    setSavingBypass(true);
    const ok = await m.refresh({ op: "bypass", domains, ips });
    setSavingBypass(false);
    if (ok) note(t.rulesSaved);
  };

  const deleteSub = async (id) => {
    const ok = await m.refresh({ op: "deleteSub", id });
    if (ok) note(t.subDeleted);
  };

  const activeProto = d.profiles?.[d.selected] || "—";

  return (
    <div className="vpnStack">
      {vs.failoverActive === 1 && (
        <div className="failoverAlert" role="alert">
          <AlertTriangle />
          <span>{t.failoverBanner}</span>
          <button
            type="button"
            className="primary"
            onClick={() => open("select", { id: d.selected })}
          >
            <RefreshCw /> {t.reconnect}
          </button>
        </div>
      )}

      {/* Active Tunnel Control Hero */}
      <section className="tunnel vpnHero">
        <Orbit />
        <div className="vpnHeroBody">
          <div className="between">
            <div className="tools">
              <span
                className={
                  "badge " +
                  (vs.failoverActive
                    ? "amber"
                    : connected
                      ? "mint"
                      : "amber")
                }
              >
                {vs.failoverActive
                  ? t.actFailover
                  : connected
                    ? t.tunnelConnected
                    : t.connUnknown}
              </span>
              <PingBadge info={pings._tunnel} />
            </div>
            <div className="tools">
              <button
                type="button"
                className="ghostBtn"
                disabled={pinging === "_tunnel"}
                onClick={() => runPing("_tunnel")}
              >
                <Activity className={pinging === "_tunnel" ? "spin" : ""} />
                {t.testTunnel}
              </button>
              <button
                type="button"
                className="ghostBtn"
                onClick={() => open("select", { id: d.selected })}
              >
                <RefreshCw /> {t.reconnect}
              </button>
            </div>
          </div>
          <div>
            <small>{activeProto}</small>
            <h2>{displayName(d.selected)}</h2>
            {d.handshake > 0 && activeProto === "WireGuard" && (
              <small>
                {t.lastWgHandshake} {stamp(d.handshake, true, lang)}
              </small>
            )}
          </div>
          <label className="failoverToggle">
            <input
              type="checkbox"
              checked={!!vs.autoDirect}
              onChange={toggleAutoDirect}
            />
            <span className="switchTrack" />
            <div>
              <strong>
                <Zap /> {t.autoDirectTitle}
              </strong>
              <small>{t.autoDirectDesc}</small>
            </div>
          </label>
        </div>
      </section>

      {/* Subscriptions Section */}
      <section className="box">
        <div className="between">
          <h2>
            <Rss /> {t.subscriptions}
            {subs.length > 0 && <em>{fa(subs.length, 0, lang)}</em>}
          </h2>
          <button
            type="button"
            className="soft"
            onClick={() => setSubModal({})}
          >
            <Plus /> {t.addSub}
          </button>
        </div>
        {subs.length > 0 ? (
          <div className="subGrid">
            {subs.map(([id, sub]) => {
              const used = (sub.upload || 0) + (sub.download || 0);
              const tot = sub.total || 0;
              const rem = tot > 0 ? Math.max(0, tot - used) : 0;
              const pct = tot > 0 ? Math.min(100, (used / tot) * 100) : 0;
              return (
                <div className="subCard" key={id}>
                  <div className="between">
                    <div>
                      <strong>{sub.name}</strong>
                      <small>
                        {fa(sub.count || 0, 0, lang)} {t.subNodes}
                        {sub.expire > 0
                          ? ` · ${t.subExpire}: ${stamp(sub.expire, true, lang)}`
                          : ` · ${t.noExpiry}`}
                      </small>
                    </div>
                    <div className="tools">
                      <button
                        type="button"
                        className="icon"
                        title={t.refreshSub}
                        aria-label={t.refreshSub}
                        onClick={() => setSubModal({ id, ...sub })}
                      >
                        <RefreshCw />
                      </button>
                      <button
                        type="button"
                        className="icon danger"
                        title={t.remove}
                        aria-label={t.remove}
                        onClick={() => deleteSub(id)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                  {tot > 0 ? (
                    <div className="subQuota">
                      <div className="between">
                        <span>
                          {t.subUsed}: <b><Size v={used} /></b>
                        </span>
                        <span>
                          {t.subRemaining}: <b><Size v={rem} /></b>
                        </span>
                      </div>
                      <progress value={used} max={tot} />
                      <div className="between">
                        <small>
                          ↓ <Size v={sub.download || 0} /> · ↑{" "}
                          <Size v={sub.upload || 0} />
                        </small>
                        <small>
                          {fa(pct, 1, lang)}% · <Size v={tot} />
                        </small>
                      </div>
                    </div>
                  ) : (
                    <small>{t.unlimited}</small>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="empty">{t.noSubsYet}</p>
        )}
      </section>

      {/* Profiles List */}
      <section className="box">
        <div className="between">
          <h2>
            <ShieldCheck /> {t.vpnProfiles}
            <em>{fa(Object.keys(d.profiles || {}).length, 0, lang)}</em>
          </h2>
          <div className="tools">
            <button
              type="button"
              disabled={pinging === "_all"}
              onClick={() => runPing("_all")}
            >
              <Activity className={pinging === "_all" ? "spin" : ""} />
              {t.pingAll}
            </button>
            <button
              type="button"
              className="soft"
              onClick={() => open("import")}
            >
              <FileUp /> {t.addProfile}
            </button>
          </div>
        </div>
        {Object.entries(d.profiles || {}).map(([id, proto]) => (
          <div className="line" key={id}>
            <div className="identity">
              <span className="square">
                <Globe2 />
              </span>
              <div>
                <strong>{displayName(id)}</strong>
                <small>
                  {proto} · <bdi>{id}</bdi>
                </small>
              </div>
            </div>
            <div className="tools">
              {id === d.selected && (
                <span className={"badge " + (connected ? "ok" : "amber")}>
                  {connected ? t.activeBadge : t.selectedBadge}
                </span>
              )}
              <PingBadge info={pings[id]} />
              <button
                type="button"
                className="icon"
                title={t.pingBtn}
                aria-label={t.pingBtn}
                disabled={pinging === id || pinging === "_all"}
                onClick={() => runPing(id)}
              >
                <Activity className={pinging === id ? "spin" : ""} />
              </button>
              <button type="button" onClick={() => open("select", { id })}>
                {id === d.selected ? t.reconnect : t.select}
              </button>
              {!["az", "de", "tr", d.selected].includes(id) && (
                <button
                  type="button"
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
      </section>

      {/* Bypass / Ignore Rules */}
      <section className="box">
        <div className="between">
          <h2>
            <ShieldOff /> {t.bypassTitle}
          </h2>
          <button
            type="button"
            className="primary"
            disabled={savingBypass}
            onClick={saveBypass}
          >
            <Check /> {savingBypass ? t.saving : t.saveRules}
          </button>
        </div>
        <p style={{ marginTop: 8 }}>{t.bypassDesc}</p>
        <div className="bypassGrid">
          <div className="bypassCol">
            <label>{t.bypassDomains}</label>
            <div className="tagInput">
              <input
                dir="ltr"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), addDomain())
                }
                placeholder={t.addDomainPlaceholder}
              />
              <button type="button" className="soft" onClick={addDomain}>
                <Plus /> {t.addBtn}
              </button>
            </div>
            <div className="tagList">
              {domains.map((dom) => (
                <span className="tag" key={dom}>
                  <bdi>{dom}</bdi>
                  <button
                    type="button"
                    aria-label={t.remove}
                    onClick={() =>
                      setDomains(domains.filter((x) => x !== dom))
                    }
                  >
                    <X />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="bypassCol">
            <label>{t.bypassIps}</label>
            <div className="tagInput">
              <input
                dir="ltr"
                value={newIp}
                onChange={(e) => setNewIp(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), addIp())
                }
                placeholder={t.addIpPlaceholder}
              />
              <button type="button" className="soft" onClick={addIp}>
                <Plus /> {t.addBtn}
              </button>
            </div>
            <div className="tagList">
              {ips.map((ipStr) => (
                <span className="tag" key={ipStr}>
                  <bdi>{ipStr}</bdi>
                  <button
                    type="button"
                    aria-label={t.remove}
                    onClick={() => setIps(ips.filter((x) => x !== ipStr))}
                  >
                    <X />
                  </button>
                </span>
              ))}
              {!ips.length && <small>{t.noBypassIps}</small>}
            </div>
          </div>
        </div>
      </section>

      {subModal && (
        <SubModal
          close={() => setSubModal(null)}
          initial={subModal.id ? subModal : null}
          data={d}
          m={m}
          note={note}
        />
      )}
    </div>
  );
}
