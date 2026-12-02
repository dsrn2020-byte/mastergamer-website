(() => {
  "use strict";

  // Master Gamer Website web stream.
  const measurementId = "G-QLHJVXHZC4";
  const preferenceKey = "mastergamer.websiteAnalytics.v1";
  const cookiePrefix = "mgweb";
  const disableKey = "ga-disable-" + measurementId;
  const production = ["www.mastergamer.com.au", "mastergamer.com.au"].includes(location.hostname);
  const debug = new URLSearchParams(location.search).get("mg_debug") === "1";
  let loaded = false;

  function preference() {
    try {
      return localStorage.getItem(preferenceKey);
    } catch {
      return null;
    }
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function pageLocation() {
    const page = new URL(location.pathname, location.origin);
    const query = new URLSearchParams(location.search);
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
      const value = query.get(key);
      if (value && /^[a-z0-9_-]{1,100}$/i.test(value)) page.searchParams.set(key, value);
    }
    return page.href;
  }

  function sendEvent(name, params = {}) {
    gtag("event", name, {
      send_to: measurementId,
      page_location: pageLocation(),
      ...(debug ? {debug_mode: true} : {}),
      ...params
    });
  }

  function start() {
    if (loaded || !/^G-[A-Z0-9]+$/.test(measurementId) || (!production && !debug)) return;
    if (preference() !== "allow") return;
    loaded = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];
    const consent = {ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"};
    gtag("consent", "default", {...consent, analytics_storage: "denied"});
    gtag("consent", "update", {...consent, analytics_storage: "granted"});
    gtag("js", new Date());
    gtag("config", measurementId, {
      send_page_view: false,
      page_location: pageLocation(),
      page_referrer: document.referrer ? new URL(document.referrer).origin : "",
      cookie_prefix: cookiePrefix, cookie_domain: "none", cookie_path: "/",
      allow_google_signals: false, allow_ad_personalization_signals: false,
      ...(debug ? {debug_mode: true} : {})
    });
    sendEvent("page_view");
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.append(script);
  }

  function stop() {
    window[disableKey] = true;
    const names = document.cookie.split(";").map(cookie => cookie.split("=")[0].trim());
    const streamCookie = "_ga_" + measurementId.slice(2);
    const legacyCookies = names.includes(streamCookie) ? ["_ga", streamCookie] : [];
    const domains = ["", "; Domain=" + location.hostname];
    if (production) domains.push("; Domain=mastergamer.com.au");
    for (const name of names) {
      if (!name.startsWith(cookiePrefix + "_") && !legacyCookies.includes(name)) continue;
      for (const domain of domains) document.cookie = name + "=; Max-Age=0; Path=/" + domain;
    }
    // Unload Google's event listeners and timers after first disabling its destination.
    if (loaded) location.reload();
  }

  function storeClick(event) {
    if (!loaded || window[disableKey] || preference() !== "allow") return;
    if (event.type === "auxclick" && event.button !== 1) return;
    const anchor = event.target.closest?.("a[href]");
    if (!anchor) return;
    const url = new URL(anchor.href);
    if (url.protocol !== "https:") return;
    let store;
    let listing;
    const apple = url.pathname.match(/\/app\/(?:[^/]+\/)?(id\d+)\/?$/);
    const android = url.searchParams.get("id");
    if (url.hostname === "apps.apple.com" && apple) {
      store = "app_store";
      listing = url.origin + "/app/" + apple[1];
    } else if (url.hostname === "play.google.com" && url.pathname === "/store/apps/details" && /^[\w.]+$/.test(android || "")) {
      store = "google_play";
      listing = url.origin + url.pathname + "?id=" + android;
    } else {
      return;
    }
    sendEvent("store_click", {store, link_domain: url.hostname, link_url: listing});
  }

  const footer = document.querySelector(".footer-links");
  const button = (label) => {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    return element;
  };
  const settings = button("Website analytics settings");
  settings.className = "analytics-settings";
  const panel = document.createElement("aside");
  panel.className = "analytics-panel";
  panel.id = "website-analytics-settings";
  panel.setAttribute("aria-label", "Website analytics settings");
  settings.setAttribute("aria-controls", panel.id);
  const description = document.createElement("p");
  description.textContent = "May we use Google Analytics cookies to count visits from our posts and clicks to the app stores? You can change your choice in the footer.";
  const policy = document.createElement("a");
  policy.href = "/cookies.html";
  policy.textContent = "Cookie policy";
  const allow = button("Allow analytics");
  const decline = button("Decline analytics");
  const actions = document.createElement("div");
  actions.append(allow, decline, policy);
  panel.append(description, actions);
  document.body.append(panel);
  footer?.append(settings);

  function render(open) {
    const choice = preference();
    panel.hidden = !open && (choice === "allow" || choice === "decline");
    settings.setAttribute("aria-expanded", String(!panel.hidden));
    allow.setAttribute("aria-pressed", String(choice === "allow"));
    decline.setAttribute("aria-pressed", String(choice === "decline"));
  }

  function choose(choice) {
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      panel.hidden = true;
      settings.setAttribute("aria-expanded", "false");
      stop();
      return;
    }
    render(false);
    if (choice === "allow") start();
    else stop();
    settings.focus({preventScroll: true});
  }

  settings.addEventListener("click", () => { render(true); allow.focus(); });
  allow.addEventListener("click", () => choose("allow"));
  decline.addEventListener("click", () => choose("decline"));
  document.addEventListener("click", storeClick, true);
  document.addEventListener("auxclick", storeClick, true);
  function sync() {
    render(false);
    if (preference() === "allow") start();
    else stop();
  }
  window.addEventListener("storage", (event) => {
    if (event.key === preferenceKey || event.key === null) sync();
  });
  window.addEventListener("pageshow", (event) => { if (event.persisted) sync(); });
  sync();
})();
