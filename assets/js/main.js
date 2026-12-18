(function () {
  "use strict";

  const cfg = window.WEDDING_CONFIG;
  const dict = window.I18N;
  const LANG_KEY = "bankbam_lang";
  const MINE_KEY = "bankbam_my_rsvp";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let lang = "en";
  let lastStatus = null; // "created" | "updated" | null — for the thank-you badge

  // ---------------------------------------------------------------------------
  // i18n
  // ---------------------------------------------------------------------------
  function t(key, vars) {
    const own = dict[lang] && dict[lang][key];
    let s = own !== undefined ? own : dict.en[key] !== undefined ? dict.en[key] : key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function initialLang() {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    if (fromUrl === "th" || fromUrl === "en") return fromUrl;
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "th" || saved === "en") return saved;
    } catch (e) { /* private mode */ }
    return "en";
  }

  function applyLang(next) {
    lang = next;
    document.documentElement.lang = lang;
    document.title = t("meta.title");
    $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));

    $("#rsvp-deadline").textContent = t("rsvp.deadline", { date: formatDate(cfg.rsvpDeadline) });
    $("#map-frame").src =
      "https://maps.google.com/maps?q=" + cfg.venueLat + "," + cfg.venueLng + "&z=16&hl=" + lang + "&output=embed";

    // Re-render visible dynamic text
    fillGroups(sideSelect.value, groupSelect.value);
    if (!$("#rsvp-done").hidden) renderDone(loadMine());
    tick();
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
  }

  function formatDate(iso) {
    return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Bangkok",
    }).format(new Date(iso));
  }

  // ---------------------------------------------------------------------------
  // Countdown
  // ---------------------------------------------------------------------------
  const start = new Date(cfg.eventStart).getTime();
  const end = new Date(cfg.eventEnd).getTime();
  const pad = (n) => String(n).padStart(2, "0");

  function tick() {
    const now = Date.now();
    const cd = $("#countdown");
    const msg = $("#countdown-message");
    if (now >= start) {
      cd.hidden = true;
      msg.hidden = false;
      msg.textContent = now < end ? t("cd.today") : t("cd.after");
      return;
    }
    let diff = Math.floor((start - now) / 1000);
    const d = Math.floor(diff / 86400); diff -= d * 86400;
    const h = Math.floor(diff / 3600); diff -= h * 3600;
    const m = Math.floor(diff / 60);
    const s = diff - m * 60;
    $('[data-cd="d"]').textContent = d;
    $('[data-cd="h"]').textContent = pad(h);
    $('[data-cd="m"]').textContent = pad(m);
    $('[data-cd="s"]').textContent = pad(s);
  }

  // ---------------------------------------------------------------------------
  // Links: maps + Google Calendar
  // ---------------------------------------------------------------------------
  function gcalUrl() {
    const fmt = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: "Bank & Bam's Wedding 💛",
      dates: fmt(cfg.eventStart) + "/" + fmt(cfg.eventEnd),
      details: "06:00 – 13:00 · Dress code: whatever makes you feel your most confident self.\n" + location.href.split("#")[0],
      location: cfg.venueName,
      ctz: "Asia/Bangkok",
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  // ---------------------------------------------------------------------------
  // RSVP
  // ---------------------------------------------------------------------------
  const form = $("#rsvp-form");
  const nameInput = $("#f-name");
  const mobileInput = $("#f-mobile");
  const sideSelect = $("#f-side");
  const groupSelect = $("#f-group");
  const countField = $("#count-field");
  const submitBtn = $("#submit-btn");

  function loadMine() {
    try { return JSON.parse(localStorage.getItem(MINE_KEY)); } catch (e) { return null; }
  }
  function saveMine(r) {
    try { localStorage.setItem(MINE_KEY, JSON.stringify(r)); } catch (e) { /* ignore */ }
  }

  /** Fill the group dropdown for the chosen side; keep `selected` if still valid. */
  function fillGroups(side, selected) {
    const list = (cfg.guestGroups && cfg.guestGroups[side]) || [];
    groupSelect.innerHTML = "";
    const ph = document.createElement("option");
    ph.value = "";
    ph.textContent = t(side ? "rsvp.groupPh" : "rsvp.groupPhSide");
    groupSelect.appendChild(ph);
    list.forEach((g) => {
      const o = document.createElement("option");
      o.value = g.key;
      o.textContent = g[lang] || g.en;
      groupSelect.appendChild(o);
    });
    groupSelect.disabled = !side;
    groupSelect.value = list.some((g) => g.key === selected) ? selected : "";
  }

  /** 0812345678 → 081-234-5678 while typing (only when the cursor is at the end). */
  function formatMobileInput() {
    const el = mobileInput;
    if (el.selectionStart !== el.value.length) return;
    let d = el.value.replace(/\D/g, "");
    if (d.startsWith("66") && d.length > 10) d = "0" + d.slice(2);
    d = d.slice(0, 10);
    el.value = d.length > 6 ? d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6)
             : d.length > 3 ? d.slice(0, 3) + "-" + d.slice(3)
             : d;
  }

  function attendingValue() {
    const el = $('input[name="attending"]:checked', form);
    return el ? el.value === "yes" : null;
  }

  function syncCountField() {
    countField.hidden = attendingValue() !== true;
  }

  function setError(id, msg, input) {
    $("#" + id).textContent = msg || "";
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function clearErrors() {
    setError("err-name", "", nameInput);
    setError("err-mobile", "", mobileInput);
    setError("err-side", "", sideSelect);
    setError("err-group", "", groupSelect);
    setError("err-attending", "");
    setError("err-form", "");
  }

  function showPanel(which) {
    form.hidden = which !== "form";
    $("#rsvp-done").hidden = which !== "done";
    $("#rsvp-closed").hidden = which !== "closed";
  }

  function renderDone(r) {
    if (!r) return;
    const name = escapeHtml(r.name.split(" ")[0]);
    $("#done-title").innerHTML = t(r.attending ? "done.yesTitle" : "done.noTitle", { name });
    $("#done-body").textContent = t(r.attending ? "done.yesBody" : "done.noBody");
    $("#done-summary").textContent = r.attending
      ? t("done.summaryYes", { count: r.guestCount, guests: r.guestCount === 1 ? "guest" : "guests" })
      : t("done.summaryNo");
    const badge = $("#done-badge");
    badge.hidden = lastStatus !== "updated";
    badge.textContent = t("done.updated");
  }

  function prefill(r) {
    if (!r) return;
    nameInput.value = r.name;
    mobileInput.value = Api.formatMobile(r.mobile);
    sideSelect.value = r.side || "";
    fillGroups(sideSelect.value, r.group);
    const a = $('input[name="attending"][value="' + (r.attending ? "yes" : "no") + '"]', form);
    if (a) a.checked = true;
    const g = $('input[name="guests"][value="' + (r.guestCount === 2 ? 2 : 1) + '"]', form);
    if (g) g.checked = true;
    syncCountField();
  }

  function setSending(on) {
    submitBtn.disabled = on;
    submitBtn.textContent = t(on ? "rsvp.sending" : submitBtn.dataset.i18n || "rsvp.submit");
  }

  async function onSubmit(e) {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value.trim().replace(/\s+/g, " ");
    const mobile = Api.normalizeMobile(mobileInput.value);
    const side = sideSelect.value;
    const group = groupSelect.value;
    const attending = attendingValue();
    const guestCount = attending ? Number(($('input[name="guests"]:checked', form) || {}).value || 1) : 0;

    let firstBad = null;
    if (!name) { setError("err-name", t("rsvp.err.name"), nameInput); firstBad = firstBad || nameInput; }
    if (!mobile) { setError("err-mobile", t("rsvp.err.mobile"), mobileInput); firstBad = firstBad || mobileInput; }
    if (!side) { setError("err-side", t("rsvp.err.side"), sideSelect); firstBad = firstBad || sideSelect; }
    else if (!group) { setError("err-group", t("rsvp.err.group"), groupSelect); firstBad = firstBad || groupSelect; }
    if (attending === null) { setError("err-attending", t("rsvp.err.attending")); firstBad = firstBad || $('input[name="attending"]', form); }
    if (firstBad) { firstBad.focus(); return; }

    const record = { name, mobile, side, group, attending, guestCount };

    // Bots fill hidden fields; pretend it worked.
    if ($("#f-website").value) { lastStatus = "created"; renderDone(record); showPanel("done"); return; }

    setSending(true);
    try {
      lastStatus = await Api.submitRsvp(record);
      saveMine(record);
      renderDone(record);
      showPanel("done");
      const done = $("#rsvp-done");
      done.focus({ preventScroll: true });
      $("#rsvp").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      const code = (err && err.code) || "";
      if (code.includes("RSVP_CLOSED")) showPanel("closed");
      else if (code.includes("INVALID_MOBILE")) setError("err-mobile", t("rsvp.err.mobile"), mobileInput);
      else if (code.includes("INVALID_NAME")) setError("err-name", t("rsvp.err.name"), nameInput);
      else if (code.includes("INVALID_GROUP")) setError("err-group", t("rsvp.err.group"), groupSelect);
      else setError("err-form", t("rsvp.err.network"));
      console.error("RSVP failed:", err);
    } finally {
      setSending(false);
    }
  }

  function initRsvp() {
    $("#demo-note").hidden = !Api.demo;
    form.addEventListener("submit", onSubmit);
    $$('input[name="attending"]', form).forEach((r) => r.addEventListener("change", () => {
      syncCountField();
      setError("err-attending", "");
    }));
    nameInput.addEventListener("input", () => setError("err-name", "", nameInput));
    mobileInput.addEventListener("input", () => { formatMobileInput(); setError("err-mobile", "", mobileInput); });
    sideSelect.addEventListener("change", () => {
      fillGroups(sideSelect.value, "");
      setError("err-side", "", sideSelect);
      setError("err-group", "", groupSelect);
    });
    groupSelect.addEventListener("change", () => setError("err-group", "", groupSelect));
    $("#change-btn").addEventListener("click", () => {
      lastStatus = null;
      prefill(loadMine());
      showPanel("form");
      nameInput.focus();
    });

    if (Date.now() > new Date(cfg.rsvpDeadline).getTime()) {
      showPanel("closed");
      return;
    }
    const mine = loadMine();
    if (mine) {
      renderDone(mine);
      showPanel("done");
    } else {
      showPanel("form");
    }
  }

  // ---------------------------------------------------------------------------
  // Chrome: top bar + reveal on scroll
  // ---------------------------------------------------------------------------
  function initChrome() {
    const bar = $("#topbar");
    const onScroll = () => bar.classList.toggle("is-scrolled", window.scrollY > window.innerHeight * 0.6);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      $$(".reveal").forEach((el) => io.observe(el));
    } else {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
    }

    $$(".lang button").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang)));
    if (cfg.heroImage) {
      const hero = $("#hero");
      $("#hero-img").src = cfg.heroImage;
      hero.classList.add("hero--photo");
      hero.style.setProperty("--hero-pos", cfg.heroPosition || "center");
    }

    $("#maps-link").href = cfg.mapsUrl;
    $("#gcal-link").href = gcalUrl();
  }

  // ---------------------------------------------------------------------------
  initChrome();
  initRsvp();
  applyLang(initialLang());
  setInterval(tick, 1000);
})();
