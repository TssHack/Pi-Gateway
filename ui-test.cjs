const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const output = process.env.SCREENSHOTS || "/tmp";
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 980 } });
    p.setDefaultTimeout(4500);
    let logged = false,
      pending = false,
      errors = [];
    const time = Math.floor(Date.now() / 1000),
      hours = Object.fromEntries(
        Array.from({ length: 24 }, (_, i) => [
          Math.floor(time / 3600) - i,
          Math.round((1 + Math.sin(i * 18) + (i % 5)) * 95000000),
        ]),
      );
    const dev = {
      name: "گوشی من",
      mac: "02:10:22:30:01:0a",
      ip: "192.168.77.25",
      hours,
      ready: 1,
      mode: "vpn",
      speed: 20,
      cap: 30 * 1e9,
      rx: 9.25 * 1e9,
      tx: 1.75 * 1e9,
      until: time + 86400 * 12,
    };
    const data = {
      account: "ehsan",
      devices: { 25: dev },
      requests: {
        "02:10:22:30:01:0b": {
          name: "گوشی علی",
          note: "برای کار روزانه",
          ip: "192.168.77.202",
          time,
        },
      },
      leases: {
        [dev.mac]: { ip: dev.ip, online: 1, signal: -50 },
        "02:10:22:30:01:0b": {
          ip: "192.168.77.202",
          online: 1,
          name: "Galaxy S24",
        },
      },
      ssid: "Pi-Gateway",
      selected: "az",
      profiles: { az: "WireGuard", tr: "WireGuard", de: "WireGuard" },
      time,
      handshake: time,
      route: 1,
      wan: 1,
      events: [],
    };
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      let u = new URL(r.request().url()),
        path = u.pathname;
      if (path === "/login") {
        logged = true;
        return r.fulfill({ json: {} });
      }
      if (path === "/api") {
        if (!logged) return r.fulfill({ status: 401, json: {} });
        let o = r.request().postDataJSON();
        if (o.op === "device") {
          data.devices[o.id] = o;
          delete data.requests[o.mac];
        }
        if (o.op === "dismissRequest") delete data.requests[o.mac];
        return r.fulfill({ json: data });
      }
      if (path === "/request") {
        let o = r.request().postDataJSON();
        return r.fulfill({
          json: {
            time,
            ssid: data.ssid,
            mode: "pending",
            ip: dev.ip,
            requested: 1,
            requestName: o.name,
            requestNote: o.note,
            requestTime: time,
          },
        });
      }
      if (path === "/me")
        return r.fulfill({
          json: {
            time,
            ssid: data.ssid,
            ...(pending ? { mode: "pending", ip: dev.ip } : dev),
          },
        });
      return r.fulfill({
        path: "www" + (path === "/" ? "/" + u.hostname + ".html" : path),
      });
    });
    const visit = async (host, sel) => {
      await p.goto("https://" + host + "/");
      await p.waitForSelector(sel);
      await p.evaluate(() => document.fonts.ready);
    };
    async function check(name, width, height = 900) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () =>
            document.fonts.check("16px Arad") &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflow or font",
      );
      if (name)
        await p.screenshot({
          path: output + "/" + name + ".png",
          fullPage: true,
        });
    }
    await visit("admin", ".signin");
    await check("login", 1250, 800);
    await p.fill("[name=user]", "sample");
    await p.fill("[name=password]", "sample");
    await p.click("form .primary");
    await p.waitForSelector(".overview");
    await check("dashboard", 1366, 920);
    assert((await p.textContent("body")).includes("Ehsan Fazli"));
    assert((await p.textContent(".reqBox")).includes("گوشی علی"));
    for (let w of [1024, 768, 375, 320])
      await check(w === 375 ? "mobile-admin" : "", w);
    await p.click(".reqBox .primary");
    await p.selectOption("[name=mode]", "vpn");
    await p.fill("[name=cap]", "1");
    await p.click("dialog button[type=submit]");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal(data.devices[2].cap, 1000000000);
    for (let k of ["devices", "usage", "vpn", "proxy", "wifi", "events"]) {
      await p.goto("https://admin/#" + k);
      await p.waitForTimeout(100);
      await check("", 375);
      await check("", 1024);
    }
    await visit("portal", ".dial");
    await check("portal", 1250, 980);
    for (let w of [1024, 768, 390, 320])
      await check(w === 390 ? "mobile-user" : "", w);
    dev.cap = 0;
    await visit("portal", ".dial");
    assert((await p.textContent(".dial")).includes("نامحدود"));
    dev.cap = 1024;
    await visit("portal", ".notice");
    assert((await p.textContent(".notice")).includes("تمام"));
    pending = true;
    await visit("portal", ".pending");
    await p.fill(".reqForm [name=name]", "گوشی تست");
    await p.click(".reqForm button[type=submit]");
    await p.waitForSelector(".reqDone");
    assert((await p.textContent("footer")).includes("Ehsan Fazli"));
    await check("pending", 390);
    // Switch to English (LTR) and verify both portal and admin
    await p.click(".langBtn");
    await p.waitForFunction(() => document.documentElement.dir === "ltr");
    assert((await p.textContent("h1")).includes("My Internet"));
    await check("portal-en", 1250, 900);
    await check("", 375);
    await visit("admin", ".overview");
    await p.click(".langBtn");
    await p.waitForFunction(() => document.documentElement.dir === "ltr");
    assert((await p.textContent("h1")).includes("Overview"));
    await p.click(".themeBtn");
    await p.waitForFunction(
      () => document.documentElement.dataset.theme === "dark",
    );
    await check("dashboard-en-dark", 1366, 920);
    await check("", 375);
    assert.deepEqual(errors, []);
    console.log("UI OK");
  } finally {
    await browser.close();
  }
})();
