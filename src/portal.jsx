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
} from "lucide-react";
import {
  fa,
  stamp,
  total,
  Size,
  status,
  labels,
  Brand,
  Chart,
  Transfer,
  Sync,
  Waiting,
  useData,
  Orbit,
  DeveloperCredit,
} from "./shared";

function Dial({ d }) {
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
        <small>حجم باقی‌مانده</small>
        <strong>{d.cap ? <Size v={left} /> : "نامحدود"}</strong>
        <span>
          {d.cap ? (
            <>
              از <Size v={d.cap} />
            </>
          ) : (
            "بدون سقف مصرف"
          )}
        </span>
      </div>
      <div className="dialFoot">
        {d.cap ? fa(100 * p, 1) + "٪ باقی مانده" : <ShieldCheck />}
      </div>
    </div>
  );
}

function AccessRequestForm({ d, model, renewal = false }) {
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
          <strong>درخواست شما ثبت شد</strong>
        </div>
        <p>
          درخواست با نام <b>{d.requestName}</b>
          {d.requestNote ? ` («${d.requestNote}»)` : ""} برای مدیر ارسال شده
          است. پس از تأیید، اینترنت به‌صورت خودکار فعال می‌شود.
        </p>
        <div className="reqDoneFoot">
          {d.requestTime > 0 && (
            <small>ثبت‌شده در {stamp(d.requestTime)}</small>
          )}
          <button
            type="button"
            className="ghostBtn"
            onClick={() => setEditing(true)}
          >
            ویرایش درخواست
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
            <UserRound /> نام شما یا دستگاه
          </span>
          <input
            name="name"
            defaultValue={d.requestName || d.name || ""}
            placeholder="مثلاً گوشی علی"
            maxLength={50}
            required
          />
        </label>
        <label>
          <span>
            <MessageSquare /> توضیح اختیاری
          </span>
          <input
            name="note"
            defaultValue={d.requestNote || ""}
            placeholder={
              renewal ? "مثلاً تمدید حجم یا زمان" : "مثلاً مهمان / کار روزانه"
            }
            maxLength={120}
          />
        </label>
      </div>
      <div className="reqActions">
        <button className="primary" type="submit" disabled={sending}>
          <Send />
          {sending
            ? "در حال ارسال…"
            : renewal
              ? "ارسال درخواست فعال‌سازی مجدد"
              : "ارسال درخواست اینترنت"}
        </button>
        {d.requested && (
          <button
            type="button"
            className="ghostBtn"
            onClick={() => setEditing(false)}
          >
            انصراف
          </button>
        )}
      </div>
    </form>
  );
}

function Portal() {
  const model = useData("/me"),
    d = model.data;
  if (!d) return <Waiting model={model} />;
  const st = status(d, d.time),
    pending = st === "pending",
    active = ["vpn", "direct", "proxy"].includes(st);
  return (
    <main className="personal">
      <header>
        <Brand />
        <Sync model={model} />
      </header>
      {model.error && <p role="alert">{model.error}</p>}
      <div className="pageTitle">
        <div>
          <small>
            <Wifi /> <bdi>{d.ssid}</bdi>
          </small>
          <h1>اینترنت من</h1>
        </div>
        <span className={"badge " + (active && d.ready ? "ok" : "amber")}>
          {active ? (d.ready ? "اینترنت فعال" : "بررسی اتصال") : labels[st]}
        </span>
      </div>
      <section className={"quota " + (pending ? "pending" : "")}>
        <div className="quotaText">
          {pending ? (
            <>
              <span className="glassIcon">
                <Clock3 />
              </span>
              <h2>در انتظار تأیید مدیر</h2>
              <p>
                به وای‌فای وصل هستید. برای دریافت اینترنت، درخواست خود را ارسال
                کنید تا مدیر شبکه دسترسی شما را فعال کند.
              </p>
              <AccessRequestForm d={d} model={model} />
              <div className="address">
                آدرس دستگاه <bdi>{d.ip}</bdi>
              </div>
            </>
          ) : (
            <>
              <div className="deviceHeading">
                <MonitorSmartphone />
                {d.name}
              </div>
              <small>حجم مصرف‌شده</small>
              <strong className="used">
                <Size v={total(d)} />
              </strong>
              <Transfer item={d} />
            </>
          )}
        </div>
        {pending ? <Orbit /> : <Dial d={d} />}
      </section>
      {!pending && !active && (
        <section className="box renewBox">
          <p className="notice">
            {st === "spent"
              ? "سهمیهٔ این دستگاه تمام شده است."
              : st === "off"
                ? "مدیر دسترسی اینترنت را بسته است."
                : "مهلت استفاده از اینترنت به پایان رسیده است."}{" "}
            می‌توانید درخواست فعال‌سازی مجدد بفرستید.
          </p>
          <AccessRequestForm d={d} model={model} renewal />
        </section>
      )}
      <div className={"portalGrid " + (pending ? "single" : "")}>
        {!pending && <Chart rows={[d]} time={d.time} />}
        <section className="box info">
          <h2>
            <Wifi /> جزئیات اتصال
          </h2>
          {[
            [Globe2, "آدرس دستگاه", d.ip],
            [
              Wifi,
              "باند وای‌فای",
              d.band === "a" ? "۵ گیگاهرتز" : "۲٫۴ گیگاهرتز",
            ],
            ...(pending
              ? []
              : [
                  [Route, "مسیر اینترنت", labels[d.mode]],
                  [
                    Gauge,
                    "سقف سرعت",
                    d.speed ? fa(d.speed) + " مگابیت بر ثانیه" : "نامحدود",
                  ],
                  [
                    CalendarClock,
                    "پایان دسترسی",
                    d.until ? stamp(d.until) : "بدون انقضا",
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
          <LockKeyhole /> این صفحه فقط اطلاعات همین دستگاه را نشان می‌دهد.
        </div>
        <DeveloperCredit />
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<Portal />);
