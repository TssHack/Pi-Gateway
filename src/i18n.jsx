import { createContext, useContext, useEffect, useState } from "react";
import { Languages, Moon, Sun } from "lucide-react";

const dict = {
  fa: {
    portalTitle: "اینترنت من | Pi Gateway",
    adminTitle: "مدیریت شبکه | Pi Gateway",
    units: ["بایت", "کیلوبایت", "مگابایت", "گیگابایت", "ترابایت"],
    modes: {
      off: "مسدود",
      vpn: "تونل VPN",
      direct: "مستقیم",
      proxy: "پراکسی",
      pending: "در انتظار تأیید",
    },
    expired: "منقضی",
    spent: "اتمام حجم",
    profiles: { az: "آذربایجان", tr: "ترکیه", de: "آلمان" },
    err429: "یک دقیقه صبر کنید و دوباره وارد شوید.",
    errConn: "ارتباط با دروازه برقرار نشد.",
    errAuth: "نام کاربری یا رمز عبور صحیح نیست.",
    errNet: "اتصال قطع شد. شبکه را بررسی کنید.",
    lastReceived: "آخرین دریافت",
    pausedSync: "توقف دریافت",
    updatedAt: "به‌روز شده در",
    resumeSync: "ادامه به‌روزرسانی",
    pauseSync: "توقف به‌روزرسانی",
    resume: "ادامه",
    pauseAuto: "توقف به‌روزرسانی خودکار",
    refresh: "تازه‌سازی",
    retry: "تلاش مجدد",
    download: "دانلود",
    upload: "آپلود",
    usageTrend: "روند مصرف",
    h24: "۲۴ ساعت",
    d7: "۷ روز",
    d30: "۳۰ روز",
    totalDlUl: "مجموع دانلود و آپلود",
    noUsageYet: "هنوز مصرفی در این بازه ثبت نشده",
    now: "اکنون",
    bytesUnit: "بایت",
    developer: "توسعه‌دهنده:",
    // Portal
    remainingQuota: "حجم باقی‌مانده",
    unlimited: "نامحدود",
    ofTotal: "از",
    noLimit: "بدون سقف مصرف",
    pctRemaining: "٪ باقی مانده",
    myInternet: "اینترنت من",
    internetActive: "اینترنت فعال",
    checkingConn: "بررسی اتصال",
    waitingApproval: "در انتظار تأیید مدیر",
    pendingDesc:
      "به وای‌فای وصل هستید. برای دریافت اینترنت، درخواست خود را ارسال کنید تا مدیر شبکه دسترسی شما را فعال کند.",
    deviceAddr: "آدرس دستگاه",
    usedQuota: "حجم مصرف‌شده",
    reqSubmitted: "درخواست شما ثبت شد",
    reqSubmittedBody: "درخواست با نام",
    reqSubmittedTail:
      "برای مدیر ارسال شده است. پس از تأیید، اینترنت به‌صورت خودکار فعال می‌شود.",
    submittedAt: "ثبت‌شده در",
    editReq: "ویرایش درخواست",
    yourName: "نام شما یا دستگاه",
    namePlaceholder: "مثلاً گوشی علی",
    optionalNote: "توضیح اختیاری",
    noteRenewPlaceholder: "مثلاً تمدید حجم یا زمان",
    noteNewPlaceholder: "مثلاً مهمان / کار روزانه",
    sending: "در حال ارسال…",
    sendRenewReq: "ارسال درخواست فعال‌سازی مجدد",
    sendAccessReq: "ارسال درخواست اینترنت",
    cancel: "انصراف",
    quotaExhaustedMsg: "سهمیهٔ این دستگاه تمام شده است.",
    blockedMsg: "مدیر دسترسی اینترنت را بسته است.",
    expiredMsg: "مهلت استفاده از اینترنت به پایان رسیده است.",
    canRequestRenew: "می‌توانید درخواست فعال‌سازی مجدد بفرستید.",
    connDetails: "جزئیات اتصال",
    wifiBand: "باند وای‌فای",
    band5: "۵ گیگاهرتز",
    band24: "۲٫۴ گیگاهرتز",
    internetRoute: "مسیر اینترنت",
    speedLimit: "سقف سرعت",
    mbpsUnit: "مگابیت بر ثانیه",
    accessExpiry: "پایان دسترسی",
    noExpiry: "بدون انقضا",
    privacyNote: "این صفحه فقط اطلاعات همین دستگاه را نشان می‌دهد.",
    // Admin nav & actions
    navHome: "نمای کلی",
    navDevices: "دستگاه‌ها",
    navUsage: "گزارش مصرف",
    navVpn: "اتصال VPN",
    navWifi: "وای‌فای",
    navProxy: "پراکسی",
    navEvents: "رویدادها",
    actDevice: "ثبت یا تغییر دستگاه",
    actReset: "بازنشانی مصرف",
    actDelete: "حذف دستگاه",
    actSelect: "انتخاب تونل",
    actRemoveProfile: "حذف پروفایل",
    actImport: "ورود پروفایل",
    actWifi: "تغییر وای‌فای",
    actProxy: "تغییر پراکسی",
    actDismissReq: "رد درخواست دسترسی",
    // Login
    networkCenter: "مرکز مدیریت شبکه",
    adminLogin: "ورود به پنل مدیر",
    adminLoginDesc: "برای مدیریت شبکه، وارد حساب خود شوید.",
    username: "نام کاربری",
    password: "رمز عبور",
    hidePass: "پنهان کردن رمز",
    showPass: "نمایش رمز",
    signingIn: "در حال ورود…",
    signInBtn: "ورود به مدیریت",
    // Requests box
    accessRequests: "درخواست‌های اینترنت",
    approveHint: "تأیید هر درخواست بلافاصله دسترسی کاربر را فعال می‌کند",
    newUser: "کاربر جدید",
    renewalBadge: "تمدید",
    approveBtn: "تأیید و تنظیم دسترسی",
    dismissBtn: "رد",
    reqDismissed: "درخواست حذف شد.",
    // Devices table
    usagePerDevice: "مصرف هر دستگاه",
    networkDevices: "دستگاه‌های شبکه",
    deviceList: "فهرست دستگاه‌ها",
    showAll: "نمایش همه",
    exportCsv: "دریافت CSV",
    searchAria: "جست‌وجو",
    searchPlaceholder: "نام، آدرس IP یا MAC",
    filterAria: "فیلتر",
    filterAll: "همه",
    filterOnline: "متصل",
    filterPending: "منتظر تأیید",
    filterOff: "بدون دسترسی",
    colDevice: "دستگاه",
    colIp: "آدرس IP",
    colAccess: "دسترسی",
    colUsageQuota: "مصرف / سهمیه",
    colTotal: "مجموع مصرف",
    unnamed: "بدون نام",
    totalShort: "مجموع",
    reconnectNeeded: "نیاز به اتصال مجدد",
    online: "متصل",
    offline: "آفلاین",
    mbpsShort: "مگابیت",
    details: "جزئیات",
    manage: "مدیریت",
    reviewAccess: "بررسی دسترسی",
    noDevicesHome: "هنوز دستگاهی به این شبکه وصل نشده است.",
    noDevicesList: "دستگاهی در این فهرست نیست.",
    // Dashboard
    networkAdmin: "مدیر شبکه",
    logout: "خروج از حساب",
    moreMenu: "بیشتر",
    adminMenuTitle: "منوی مدیریت",
    newDevice: "دستگاه جدید",
    tunnelConnected: "تونل متصل",
    connUnknown: "اتصال نامشخص",
    manageConn: "مدیریت اتصال",
    wifiSettings: "تنظیمات شبکه",
    connectedDevices: "دستگاه متصل",
    pendingApproval: "منتظر تأیید",
    accessRequestStat: "درخواست دسترسی",
    wanConnected: "کابل متصل",
    wanDisconnected: "کابل قطع",
    ghz: "گیگاهرتز",
    grandTotal: "مجموع مصرف",
    usageReportLink: "گزارش مصرف",
    // VPN
    vpnProfiles: "پروفایل‌ها",
    addProfile: "افزودن پروفایل",
    activeBadge: "فعال",
    selectedBadge: "انتخاب‌شده",
    reconnect: "اتصال مجدد",
    select: "انتخاب",
    remove: "حذف",
    vpnNote:
      "تغییر پروفایل برای همهٔ دستگاه‌هایی است که از VPN استفاده می‌کنند. دامنه‌های ‎.ir با DNS گیت‌وی از مسیر مستقیم می‌گذرند.",
    lastWgHandshake: "آخرین ارتباط WireGuard در",
    // Wi-Fi
    edit: "ویرایش",
    activeBand: "باند فعال",
    portalIpLabel: "آدرس پنل کاربران",
    staticIpRange: "بازهٔ IP ثابت",
    tempIpRange: "بازهٔ موقت",
    // Proxy
    sharedProxy: "پراکسی مشترک",
    settings: "تنظیمات",
    serviceOn: "سرویس روشن",
    serviceOff: "سرویس خاموش",
    noProxyYet: "هنوز سروری ثبت نشده است.",
    proxyNote:
      "فقط ترافیک TCP دستگاه‌هایی که مسیر پراکسی دارند به سرور فرستاده می‌شود. UDP به‌جز DNS بسته است.",
    // Events
    recentChanges: "آخرین تغییرات",
    noEventsYet: "هنوز تغییری ثبت نشده است.",
    // Editor Modal
    close: "بستن",
    manageDevice: "مدیریت دستگاه",
    registerDevice: "ثبت و بررسی دسترسی",
    topDestinations: "مقصدهای پرترافیک",
    noDestYet: "هنوز مقصدی ثبت نشده است.",
    destNote:
      "آمار مقصد بر اساس IP است. مقصد نهایی پراکسی در این گزارش نیست.",
    deviceName: "نام دستگاه",
    macAddr: "آدرس MAC",
    staticIpLast: "بخش آخر IP ثابت 192.168.77.x",
    quotaLabel: "حجم مجاز",
    quotaUnitAria: "واحد حجم",
    gbLabel: "گیگابایت",
    mbLabel: "مگابایت",
    speedEachWay: "سقف هر جهت (Mbps)",
    presetsAria: "سهمیه‌های آماده",
    preset500mb: "۵۰۰ مگابایت",
    preset1gb: "۱ گیگابایت",
    preset5gb: "۵ گیگابایت",
    preset10gb: "۱۰ گیگابایت",
    preset50gb: "۵۰ گیگابایت",
    expiryLocal: "انقضای دسترسی به وقت محلی",
    quotaHelp:
      "صفر یعنی نامحدود. واحدها به‌صورت خودکار بین مگابایت و گیگابایت نمایش داده می‌شوند.",
    reportBtn: "گزارش",
    resetUsageBtn: "صفر کردن مصرف",
    deleteDeviceBtn: "حذف دستگاه",
    profileIdLabel: "شناسهٔ جدید با حروف کوچک لاتین",
    profileIdPlaceholder: "مثلاً germany_vless",
    protocolLabel: "پروتکل",
    v2rayOption:
      "V2Ray / Xray / Sing-box (VLESS, VMess, Trojan, SS, Hysteria2, TUIC)",
    v2rayLinkLabel: "لینک اشتراک‌گذاری یا JSON",
    v2rayLinkPlaceholder:
      "vless://... یا vmess://... یا trojan://... یا ss://... یا hysteria2://... یا tuic://... یا JSON",
    detectedProto: "پروتکل شناسایی‌شده:",
    v2rayHelp:
      "لینک VLESS (شامل Reality)، VMess، Trojan، Shadowsocks، Hysteria2، TUIC یا خروجی Sing-box JSON را مستقیم جای‌گذاری کنید.",
    configFileLabel: "فایل پیکربندی",
    wgOvpnHelp:
      "از یک Peer و یک IPv4 همراه DNS برای WireGuard یا فایل OpenVPN با گواهی داخلی استفاده کنید.",
    connType: "نوع اتصال",
    serverIpv4: "آدرس IPv4 سرور",
    portLabel: "پورت",
    optionalUser: "نام کاربری اختیاری",
    proxyPass: "رمز پراکسی",
    proxyReenterNote: "برای تغییر، اطلاعات ورود را دوباره وارد کنید.",
    wifiName: "نام وای‌فای",
    wifiNewPass: "رمز جدید، برای حفظ رمز فعلی خالی بگذارید",
    freqBand: "باند فرکانسی",
    wifiDisconnectNote:
      "با تغییر شبکه، ارتباط وای‌فای قطع می‌شود. دوباره به شبکه متصل شوید.",
    confirmSelect:
      "اتصال همهٔ کاربران VPN موقتاً قطع می‌شود. ادامه می‌دهید؟",
    confirmDanger: "این اقدام برگشت‌پذیر نیست. ادامه می‌دهید؟",
    saving: "در حال اعمال تغییرات…",
    confirmSave: "تأیید و ذخیره",
    savedToast: "تغییرات ذخیره شد.",
    reconnectToast: "برای دریافت IP جدید دوباره به وای‌فای وصل شوید.",
    fileTooLarge: "حجم فایل باید کمتر از ۶۵ کیلوبایت باشد.",
    // Advanced VPN
    actPing: "تست پینگ",
    actVpnSettings: "تنظیمات VPN",
    actBypass: "تغییر قوانین اگنور",
    actSaveSub: "ثبت اشتراک",
    actDeleteSub: "حذف اشتراک",
    actFailover: "تغییر خودکار مسیر",
    pingAll: "تست پینگ همه",
    testTunnel: "تست پینگ تونل",
    pingBtn: "پینگ",
    timeout: "قطع / تایم‌اوت",
    msUnit: "میلی‌ثانیه",
    autoDirectTitle: "اتصال مستقیم خودکار هنگام قطعی VPN",
    autoDirectDesc:
      "اگر تونل VPN قطع شود یا پاسخ ندهد، ترافیک کاربران VPN به‌طور خودکار مستقیم از کابل عبور می‌کند و پس از وصل شدن دوباره به VPN برمی‌گردد.",
    failoverBanner:
      "تونل VPN در دسترس نیست — حالت اضطراری مستقیم به‌صورت خودکار فعال شده تا اینترنت کاربران قطع نشود.",
    subscriptions: "اشتراک‌ها (Subscription)",
    addSub: "افزودن اشتراک",
    subName: "نام اشتراک",
    subNamePlaceholder: "مثلاً اشتراک اصلی",
    subUrl: "لینک اشتراک (Subscription URL)",
    fetchSubBtn: "دریافت سرورها و حجم",
    fetchingSub: "در حال دریافت…",
    importSelected: "ورود سرورهای انتخاب‌شده",
    nodesFound: "سرور یافت شد",
    noSubsYet: "هنوز لینک اشتراکی ثبت نشده است.",
    subUsed: "مصرف‌شده",
    subRemaining: "باقی‌مانده",
    subExpire: "انقضا",
    subNodes: "سرور",
    refreshSub: "به‌روزرسانی",
    subSaved: "اشتراک و سرورها با موفقیت ذخیره شدند.",
    subDeleted: "اشتراک حذف شد.",
    bypassTitle: "قوانین عبور مستقیم (Ignore Rules)",
    bypassDesc:
      "دامنه‌ها و آی‌پی‌های زیر از VPN عبور نمی‌کنند و مستقیم از طریق مودم (کابل) باز می‌شوند.",
    bypassDomains: "دامنه‌های مستقیم (مثلاً ir یا digikala.com)",
    bypassIps: "آی‌پی‌ها یا CIDR مستقیم (مثلاً 185.51.200.2)",
    addDomainPlaceholder: "مثلاً snapp.ir",
    addIpPlaceholder: "مثلاً 185.51.200.2 یا 10.0.0.0/8",
    addBtn: "افزودن",
    saveRules: "ذخیره و اعمال قوانین",
    rulesSaved: "قوانین عبور مستقیم اعمال شد.",
    noBypassIps: "هیچ آی‌پی مستقیمی ثبت نشده است.",
    // System & Pi Management
    navSystem: "سیستم و منابع",
    actSys: "عملیات سیستم",
    cpuUsage: "پردازنده (CPU)",
    cpuTemp: "دمای پردازنده",
    ramUsage: "حافظه (RAM)",
    diskUsage: "فضای دیسک",
    uptimeLabel: "زمان کارکرد",
    loadAvgLabel: "بار سیستم",
    modelLabel: "مدل سخت‌افزار",
    hostnameLabel: "نام میزبان",
    servicesTitle: "وضعیت سرویس‌ها",
    powerControls: "کنترل برق و سرویس‌های رزبری‌پای",
    restartGatewayBtn: "راه‌اندازی مجدد گیت‌وی",
    restartPanelBtn: "راه‌اندازی مجدد پنل",
    rebootPiBtn: "ری‌استارت رزبری‌پای",
    shutdownPiBtn: "خاموش کردن رزبری‌پای",
    confirmReboot: "رزبری‌پای ری‌استارت می‌شود و اتصال شبکه حدود ۱ دقیقه قطع خواهد شد. ادامه می‌دهید؟",
    confirmShutdown: "رزبری‌پای به‌طور کامل خاموش می‌شود و برای روشن کردن دوباره باید برق آن را قطع و وصل کنید. ادامه می‌دهید؟",
    confirmRestartGw: "اتصال وای‌فای و VPN برای چند ثانیه قطع و دوباره وصل می‌شود. ادامه می‌دهید؟",
    sysCmdSent: "دستور با موفقیت ارسال شد.",
    days: "روز",
    hoursUnit: "ساعت",
    minsUnit: "دقیقه",
    // Self-service portal controls
    allowSelfControl: "اجازه به کاربر برای تغییر مسیر و انتخاب سرور VPN از پنل شخصی",
    portalControlTitle: "کنترل اتصال و VPN من",
    portalModeLabel: "حالت اینترنت شما",
    portalTurnOff: "خاموش",
    portalServersTitle: "انتخاب سرور VPN",
    portalServerActive: "فعال",
    portalSwitchBtn: "اتصال",
    portalFailoverNote: "تونل VPN موقتاً در دسترس نیست؛ اتصال شما خودکار مستقیم است.",
  },
  en: {
    portalTitle: "My Internet | Pi Gateway",
    adminTitle: "Network Admin | Pi Gateway",
    units: ["B", "KB", "MB", "GB", "TB"],
    modes: {
      off: "Blocked",
      vpn: "VPN Tunnel",
      direct: "Direct",
      proxy: "Proxy",
      pending: "Pending Approval",
    },
    expired: "Expired",
    spent: "Quota Reached",
    profiles: { az: "Azerbaijan", tr: "Turkey", de: "Germany" },
    err429: "Please wait a minute and try signing in again.",
    errConn: "Could not communicate with the gateway.",
    errAuth: "Invalid username or password.",
    errNet: "Connection lost. Please check your network.",
    lastReceived: "Last received",
    pausedSync: "Auto-refresh paused",
    updatedAt: "Updated at",
    resumeSync: "Resume auto-refresh",
    pauseSync: "Pause auto-refresh",
    resume: "Resume",
    pauseAuto: "Pause auto-refresh",
    refresh: "Refresh",
    retry: "Retry",
    download: "Download",
    upload: "Upload",
    usageTrend: "Usage Trend",
    h24: "24 Hours",
    d7: "7 Days",
    d30: "30 Days",
    totalDlUl: "Total download & upload",
    noUsageYet: "No traffic recorded in this period",
    now: "Now",
    bytesUnit: "bytes",
    developer: "Developer:",
    // Portal
    remainingQuota: "Remaining Quota",
    unlimited: "Unlimited",
    ofTotal: "of",
    noLimit: "No usage cap",
    pctRemaining: "% remaining",
    myInternet: "My Internet",
    internetActive: "Internet Active",
    checkingConn: "Checking Connection",
    waitingApproval: "Waiting for Admin Approval",
    pendingDesc:
      "You are connected to Wi-Fi. Submit an access request below so the network administrator can activate your internet.",
    deviceAddr: "Device IP",
    usedQuota: "Data Used",
    reqSubmitted: "Request Submitted",
    reqSubmittedBody: "Your request as",
    reqSubmittedTail:
      "has been sent to the administrator. Internet will activate automatically once approved.",
    submittedAt: "Submitted at",
    editReq: "Edit Request",
    yourName: "Your Name or Device",
    namePlaceholder: "e.g. Ali's Phone",
    optionalNote: "Optional Note",
    noteRenewPlaceholder: "e.g. Quota or time renewal",
    noteNewPlaceholder: "e.g. Guest / Daily work",
    sending: "Sending…",
    sendRenewReq: "Request Reactivation",
    sendAccessReq: "Request Internet Access",
    cancel: "Cancel",
    quotaExhaustedMsg: "This device has used its entire data quota.",
    blockedMsg: "Internet access has been disabled by the administrator.",
    expiredMsg: "Your internet access period has expired.",
    canRequestRenew: "You can send a reactivation request below.",
    connDetails: "Connection Details",
    wifiBand: "Wi-Fi Band",
    band5: "5 GHz",
    band24: "2.4 GHz",
    internetRoute: "Internet Route",
    speedLimit: "Speed Limit",
    mbpsUnit: "Mbps",
    accessExpiry: "Access Expires",
    noExpiry: "Never",
    privacyNote: "This page only displays information for this device.",
    // Admin nav & actions
    navHome: "Overview",
    navDevices: "Devices",
    navUsage: "Usage Report",
    navVpn: "VPN Tunnel",
    navWifi: "Wi-Fi",
    navProxy: "Proxy",
    navEvents: "Events",
    actDevice: "Update Device",
    actReset: "Reset Usage",
    actDelete: "Delete Device",
    actSelect: "Select Tunnel",
    actRemoveProfile: "Remove Profile",
    actImport: "Import Profile",
    actWifi: "Update Wi-Fi",
    actProxy: "Update Proxy",
    actDismissReq: "Dismiss Access Request",
    // Login
    networkCenter: "Network Control Center",
    adminLogin: "Admin Sign In",
    adminLoginDesc: "Sign in to manage your gateway and connected devices.",
    username: "Username",
    password: "Password",
    hidePass: "Hide password",
    showPass: "Show password",
    signingIn: "Signing in…",
    signInBtn: "Sign In",
    // Requests box
    accessRequests: "Access Requests",
    approveHint: "Approving a request activates internet access immediately",
    newUser: "New User",
    renewalBadge: "Renewal",
    approveBtn: "Approve & Configure",
    dismissBtn: "Dismiss",
    reqDismissed: "Request dismissed.",
    // Devices table
    usagePerDevice: "Usage per Device",
    networkDevices: "Network Devices",
    deviceList: "Device List",
    showAll: "View All",
    exportCsv: "Export CSV",
    searchAria: "Search",
    searchPlaceholder: "Name, IP, or MAC",
    filterAria: "Filter",
    filterAll: "All",
    filterOnline: "Online",
    filterPending: "Pending",
    filterOff: "No Access",
    colDevice: "Device",
    colIp: "IP Address",
    colAccess: "Access",
    colUsageQuota: "Usage / Quota",
    colTotal: "Total Usage",
    unnamed: "Unnamed",
    totalShort: "Total",
    reconnectNeeded: "Reconnect required",
    online: "Online",
    offline: "Offline",
    mbpsShort: "Mbps",
    details: "Details",
    manage: "Manage",
    reviewAccess: "Review Access",
    noDevicesHome: "No devices have connected to this network yet.",
    noDevicesList: "No matching devices found.",
    // Dashboard
    networkAdmin: "Administrator",
    logout: "Sign Out",
    moreMenu: "More",
    adminMenuTitle: "Admin Menu",
    newDevice: "Add Device",
    tunnelConnected: "Tunnel Connected",
    connUnknown: "Status Unknown",
    manageConn: "Manage Tunnel",
    wifiSettings: "Wi-Fi Settings",
    connectedDevices: "Online Devices",
    pendingApproval: "Pending Approval",
    accessRequestStat: "Access Requests",
    wanConnected: "WAN Connected",
    wanDisconnected: "WAN Disconnected",
    ghz: "GHz",
    grandTotal: "Total Traffic",
    usageReportLink: "Usage Report",
    // VPN
    vpnProfiles: "VPN Profiles",
    addProfile: "Add Profile",
    activeBadge: "Active",
    selectedBadge: "Selected",
    reconnect: "Reconnect",
    select: "Select",
    remove: "Remove",
    vpnNote:
      "Switching profiles applies to all devices using the VPN Tunnel mode. .ir domains route directly via the gateway DNS.",
    lastWgHandshake: "Last WireGuard handshake at",
    // Wi-Fi
    edit: "Edit",
    activeBand: "Active Band",
    portalIpLabel: "User Portal Address",
    staticIpRange: "Static IP Pool",
    tempIpRange: "Temporary Pool",
    // Proxy
    sharedProxy: "Shared Upstream Proxy",
    settings: "Configure",
    serviceOn: "Service Active",
    serviceOff: "Service Stopped",
    noProxyYet: "No upstream proxy configured yet.",
    proxyNote:
      "Only TCP traffic from devices in Proxy mode is routed upstream. Non-DNS UDP traffic is blocked.",
    // Events
    recentChanges: "Recent Activity",
    noEventsYet: "No events recorded yet.",
    // Editor Modal
    close: "Close",
    manageDevice: "Manage Device",
    registerDevice: "Approve & Register Device",
    topDestinations: "Top Destinations",
    noDestYet: "No destinations recorded yet.",
    destNote:
      "Destination stats are IP-based. Final destinations in Proxy mode are not logged.",
    deviceName: "Device Name",
    macAddr: "MAC Address",
    staticIpLast: "Static IP Octet 192.168.77.x",
    quotaLabel: "Data Quota",
    quotaUnitAria: "Quota unit",
    gbLabel: "GB",
    mbLabel: "MB",
    speedEachWay: "Speed Cap per Direction (Mbps)",
    presetsAria: "Quick quota presets",
    preset500mb: "500 MB",
    preset1gb: "1 GB",
    preset5gb: "5 GB",
    preset10gb: "10 GB",
    preset50gb: "50 GB",
    expiryLocal: "Access Expiration (Local Time)",
    quotaHelp:
      "Set to 0 for unlimited. Units automatically scale between MB and GB.",
    reportBtn: "Report",
    resetUsageBtn: "Reset Usage",
    deleteDeviceBtn: "Delete Device",
    profileIdLabel: "Profile ID (lowercase letters/digits)",
    profileIdPlaceholder: "e.g. germany_vless",
    protocolLabel: "Protocol",
    v2rayOption:
      "V2Ray / Xray / Sing-box (VLESS, VMess, Trojan, SS, Hysteria2, TUIC)",
    v2rayLinkLabel: "Share Link or JSON",
    v2rayLinkPlaceholder:
      "vless://... or vmess://... or trojan://... or ss://... or hysteria2://... or tuic://... or JSON",
    detectedProto: "Detected protocol:",
    v2rayHelp:
      "Paste a VLESS (including Reality), VMess, Trojan, Shadowsocks, Hysteria2, TUIC share link or Sing-box JSON.",
    configFileLabel: "Configuration File",
    wgOvpnHelp:
      "Use a WireGuard config with one Peer, IPv4 Address & DNS, or an inline OpenVPN profile.",
    connType: "Proxy Type",
    serverIpv4: "Server IPv4 Address",
    portLabel: "Port",
    optionalUser: "Username (Optional)",
    proxyPass: "Proxy Password",
    proxyReenterNote: "Re-enter credentials when updating proxy settings.",
    wifiName: "Wi-Fi SSID",
    wifiNewPass: "New Password (leave blank to keep current)",
    freqBand: "Frequency Band",
    wifiDisconnectNote:
      "Changing Wi-Fi settings briefly disconnects wireless clients.",
    confirmSelect:
      "All VPN users will briefly disconnect while switching profiles. Continue?",
    confirmDanger: "This action cannot be undone. Continue?",
    saving: "Applying changes…",
    confirmSave: "Confirm & Save",
    savedToast: "Changes saved.",
    reconnectToast: "Reconnect to Wi-Fi to receive the new static IP.",
    fileTooLarge: "File size must be under 65 KB.",
    // Advanced VPN
    actPing: "Latency Check",
    actVpnSettings: "VPN Settings",
    actBypass: "Update Bypass Rules",
    actSaveSub: "Save Subscription",
    actDeleteSub: "Delete Subscription",
    actFailover: "Auto-Failover",
    pingAll: "Ping All",
    testTunnel: "Test Tunnel",
    pingBtn: "Ping",
    timeout: "Timeout",
    msUnit: "ms",
    autoDirectTitle: "Auto-Fallback to Direct on VPN Failure",
    autoDirectDesc:
      "If the active VPN tunnel goes down, VPN clients automatically fall back to Direct WAN routing and seamlessly return to VPN once recovered.",
    failoverBanner:
      "VPN tunnel is unreachable — Direct Failover is currently active so clients stay online.",
    subscriptions: "Subscriptions",
    addSub: "Add Subscription",
    subName: "Subscription Name",
    subNamePlaceholder: "e.g. Main Provider",
    subUrl: "Subscription URL",
    fetchSubBtn: "Fetch Nodes & Usage",
    fetchingSub: "Fetching…",
    importSelected: "Import Selected Nodes",
    nodesFound: "nodes found",
    noSubsYet: "No subscription URLs added yet.",
    subUsed: "Used",
    subRemaining: "Remaining",
    subExpire: "Expires",
    subNodes: "nodes",
    refreshSub: "Refresh",
    subSaved: "Subscription and selected nodes imported.",
    subDeleted: "Subscription removed.",
    bypassTitle: "Bypass / Ignore Rules (Direct Routing)",
    bypassDesc:
      "Domains and IPs listed below bypass the VPN tunnel and route directly over the WAN interface.",
    bypassDomains: "Bypass Domains (e.g. ir, digikala.com)",
    bypassIps: "Bypass IPs / CIDRs (e.g. 185.51.200.2)",
    addDomainPlaceholder: "e.g. github.com",
    addIpPlaceholder: "e.g. 185.51.200.2 or 10.0.0.0/8",
    addBtn: "Add",
    saveRules: "Save & Apply Rules",
    rulesSaved: "Bypass rules saved and applied.",
    noBypassIps: "No bypass IPs configured yet.",
    // System & Pi Management
    navSystem: "System",
    actSys: "System Action",
    cpuUsage: "CPU Usage",
    cpuTemp: "CPU Temp",
    ramUsage: "Memory (RAM)",
    diskUsage: "Disk Usage",
    uptimeLabel: "Uptime",
    loadAvgLabel: "Load Average",
    modelLabel: "Hardware Model",
    hostnameLabel: "Hostname",
    servicesTitle: "Service Health",
    powerControls: "Raspberry Pi Power & Services",
    restartGatewayBtn: "Restart Gateway",
    restartPanelBtn: "Restart Panel",
    rebootPiBtn: "Reboot Raspberry Pi",
    shutdownPiBtn: "Shutdown Raspberry Pi",
    confirmReboot: "The Raspberry Pi will reboot and network access will be interrupted for ~1 minute. Continue?",
    confirmShutdown: "The Raspberry Pi will power off completely. You will need to cycle power to turn it back on. Continue?",
    confirmRestartGw: "Wi-Fi and VPN connections will briefly reset. Continue?",
    sysCmdSent: "Command sent successfully.",
    days: "d",
    hoursUnit: "h",
    minsUnit: "m",
    // Self-service portal controls
    allowSelfControl: "Allow user to switch mode & VPN server from Personal Portal",
    portalControlTitle: "My Connection & VPN Control",
    portalModeLabel: "Your Internet Mode",
    portalTurnOff: "Off",
    portalServersTitle: "Select VPN Server",
    portalServerActive: "Active",
    portalSwitchBtn: "Connect",
    portalFailoverNote: "VPN tunnel is temporarily unreachable; your traffic is routed directly.",
  },
};

const LangContext = createContext({
  lang: "fa",
  setLang: () => {},
  theme: "light",
  setTheme: () => {},
  t: dict.fa,
});

export function getLang() {
  try {
    return localStorage.getItem("pi_lang") === "en" ? "en" : "fa";
  } catch {
    return "fa";
  }
}

export function getTheme(page) {
  try {
    const saved = localStorage.getItem("pi_theme_" + page);
    if (saved === "dark" || saved === "light") return saved;
  } catch {}
  return page === "portal" ? "dark" : "light";
}

export function LangProvider({ page = "portal", children }) {
  const [lang, setLangState] = useState(getLang);
  const [theme, setThemeState] = useState(() => getTheme(page));

  const setLang = (next) => {
    const val = next === "en" ? "en" : "fa";
    setLangState(val);
    try {
      localStorage.setItem("pi_lang", val);
    } catch {}
  };

  const setTheme = (next) => {
    const val = next === "dark" ? "dark" : "light";
    setThemeState(val);
    try {
      localStorage.setItem("pi_theme_" + page, val);
    } catch {}
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    document.title =
      page === "admin" ? dict[lang].adminTitle : dict[lang].portalTitle;
  }, [lang, page]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#111122" : "#f5f6fb");
  }, [theme]);

  return (
    <LangContext.Provider
      value={{ lang, setLang, theme, setTheme, t: dict[lang] }}
    >
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <button
      type="button"
      className="langBtn"
      aria-label={lang === "fa" ? "Switch to English" : "تغییر زبان به فارسی"}
      onClick={() => setLang(lang === "fa" ? "en" : "fa")}
    >
      <Languages />
      <span>{lang === "fa" ? "EN" : "فارسی"}</span>
    </button>
  );
}

export function ThemeToggle() {
  const { lang, theme, setTheme } = useLang();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="icon themeBtn"
      aria-label={
        dark
          ? lang === "fa"
            ? "حالت روشن"
            : "Light mode"
          : lang === "fa"
            ? "حالت تیره"
            : "Dark mode"
      }
      title={
        dark
          ? lang === "fa"
            ? "حالت روشن"
            : "Light mode"
          : lang === "fa"
            ? "حالت تیره"
            : "Dark mode"
      }
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

export { dict };
