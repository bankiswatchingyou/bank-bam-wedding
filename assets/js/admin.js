(function () {
  "use strict";

  const SESSION_KEY = "bankbam_admin_session";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  let session = null;
  let rows = [];
  let filter = "all";
  let groupFilter = "";

  const cfg = window.WEDDING_CONFIG || {};
  const SIDES = [
    { key: "groom", label: "Bank's side" },
    { key: "bride", label: "Bam's side" },
  ];
  const sideLabel = (k) => (SIDES.find((x) => x.key === k) || {}).label || "Not set";
  const groupText = (r) => (r.side ? Api.groupLabel(r.side, r.guest_group, "en") : "");

  function buildGroupFilter() {
    const sel = $("#group-filter");
    let html = '<option value="">All groups</option>';
    SIDES.forEach((sd) => {
      html += `<optgroup label="${esc(sd.label)}"><option value="side:${sd.key}">All of ${esc(sd.label)}</option>`;
      ((cfg.guestGroups || {})[sd.key] || []).forEach((g) => {
        html += `<option value="group:${sd.key}:${esc(g.key)}">${esc(g.en)}</option>`;
      });
      html += "</optgroup>";
    });
    sel.innerHTML = html;
  }

  function matchesGroup(r) {
    if (!groupFilter) return true;
    const [kind, side, key] = groupFilter.split(":");
    if (kind === "side") return r.side === side;
    return r.side === side && r.guest_group === key;
  }

  function renderGroups() {
    const coming = rows.filter((r) => r.attending);
    $("#groups").innerHTML = SIDES.map((sd) => {
      const mine = coming.filter((r) => r.side === sd.key);
      const total = mine.reduce((n, r) => n + Number(r.guest_count || 0), 0);
      const items = ((cfg.guestGroups || {})[sd.key] || []).map((g) => {
        const inGroup = mine.filter((r) => r.guest_group === g.key);
        const guests = inGroup.reduce((n, r) => n + Number(r.guest_count || 0), 0);
        return `<li><span>${esc(g.en)}</span><span class="num">${guests}</span></li>`;
      }).join("");
      return `<section class="group-card">
        <h2 class="group-card__title">${esc(sd.label)}</h2>
        <p class="group-card__total"><b>${total}</b> ${total === 1 ? "guest" : "guests"} coming</p>
        <ul class="group-card__list">${items}</ul>
      </section>`;
    }).join("");
  }

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmtTime = (iso) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok",
    }).format(new Date(iso));

  // ---------- session ----------
  function loadSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      if (s && s.expires_at * 1000 > Date.now() + 30000) return s;
    } catch (e) { /* ignore */ }
    return null;
  }
  function saveSession(s) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
  function clearSession() { sessionStorage.removeItem(SESSION_KEY); session = null; }

  function show(view) {
    $("#login").hidden = view !== "login";
    $("#dashboard").hidden = view !== "dashboard";
    $("#signout-btn").hidden = view !== "dashboard" || Api.demo;
  }

  // ---------- data ----------
  async function load() {
    $("#meta").textContent = "Loading…";
    try {
      rows = await Api.listRsvps(session.access_token);
      render();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearSession();
        show("login");
        $("#login-error").textContent = "Your session expired. Please sign in again.";
      } else {
        $("#meta").textContent = "Couldn't load RSVPs: " + err.message;
      }
    }
  }

  function render() {
    const yes = rows.filter((r) => r.attending);
    const total = yes.reduce((sum, r) => sum + Number(r.guest_count || 0), 0);
    $("#s-total").textContent = total;
    $("#s-yes").textContent = yes.length;
    $("#s-plus").textContent = yes.filter((r) => Number(r.guest_count) === 2).length;
    $("#s-no").textContent = rows.length - yes.length;

    renderGroups();

    const q = $("#search").value.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const visible = rows.filter((r) => {
      if (filter === "yes" && !r.attending) return false;
      if (filter === "no" && r.attending) return false;
      if (!matchesGroup(r)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        groupText(r).toLowerCase().includes(q) ||
        (qDigits && r.mobile.replace(/\D/g, "").includes(qDigits))
      );
    });

    $("#rows").innerHTML = visible
      .map(
        (r) => `<tr>
          <td class="c-name">${esc(r.name)}</td>
          <td class="c-mobile"><a href="tel:${esc(r.mobile)}">${esc(Api.formatMobile(r.mobile))}</a></td>
          <td class="c-group"><span class="side side--${esc(r.side || "none")}">${esc(sideLabel(r.side).replace("'s side", ""))}</span> ${esc(groupText(r))}</td>
          <td class="c-reply"><span class="pill ${r.attending ? "pill--yes" : "pill--no"}">${r.attending ? "Coming" : "Not coming"}</span></td>
          <td class="c-guests num">${Number(r.guest_count)}</td>
          <td class="c-updated muted">${esc(fmtTime(r.updated_at))}</td>
        </tr>`
      )
      .join("");

    const empty = $("#empty");
    empty.hidden = visible.length > 0;
    empty.textContent = rows.length
      ? "No guests match this filter."
      : Api.demo
        ? "No RSVPs yet. Submit one on the invitation page to see it here."
        : "No RSVPs yet. (If you expected some, check that your email is in the wedding_admins table.)";
    $(".table-wrap").hidden = visible.length === 0;

    $("#meta").textContent =
      `${rows.length} ${rows.length === 1 ? "reply" : "replies"} · showing ${visible.length} · updated ${fmtTime(new Date().toISOString())}`;
  }

  function exportCsv() {
    const header = ["Name", "Mobile", "Side", "Group", "Attending", "Guests", "First replied", "Last updated"];
    const cell = (v) => {
      const s = String(v == null ? "" : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [header.join(",")].concat(
      rows.map((r) =>
        // ="0812…" keeps the leading zero when opened in Excel / Google Sheets
        [r.name, '="' + r.mobile + '"', r.side ? sideLabel(r.side) : "", groupText(r), r.attending ? "Yes" : "No", r.guest_count, fmtTime(r.created_at), fmtTime(r.updated_at)]
          .map(cell)
          .join(",")
      )
    );
    // BOM so Excel shows Thai names correctly
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bank-bam-rsvps-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- events ----------
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#login-btn");
    $("#login-error").textContent = "";
    btn.disabled = true;
    btn.textContent = "Signing in…";
    try {
      session = await Api.signIn($("#a-email").value.trim(), $("#a-password").value);
      saveSession(session);
      $("#a-password").value = "";
      show("dashboard");
      load();
    } catch (err) {
      $("#login-error").textContent =
        err.code === "NETWORK" ? "Couldn't reach the server. Check your connection." : "Wrong email or password.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });

  $("#signout-btn").addEventListener("click", async () => {
    const token = session && session.access_token;
    clearSession();
    rows = [];
    show("login");
    await Api.signOut(token);
  });

  $("#refresh-btn").addEventListener("click", load);
  $("#csv-btn").addEventListener("click", exportCsv);
  $("#search").addEventListener("input", render);
  $("#group-filter").addEventListener("change", (e) => { groupFilter = e.target.value; render(); });
  buildGroupFilter();
  $$(".toolbar__filters button").forEach((b) =>
    b.addEventListener("click", () => {
      filter = b.dataset.filter;
      $$(".toolbar__filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    })
  );

  // ---------- start ----------
  $("#demo-note").hidden = !Api.demo;
  if (Api.demo) {
    session = { access_token: "demo" };
    show("dashboard");
    load();
  } else {
    session = loadSession();
    if (session) { show("dashboard"); load(); } else { show("login"); }
  }
})();
