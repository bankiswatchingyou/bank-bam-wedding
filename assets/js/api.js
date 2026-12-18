/*
 * Data layer. Talks to Supabase over plain fetch (no library needed).
 * If config.js has no Supabase keys, it runs in demo mode and keeps
 * RSVPs in localStorage so you can try the site before setting up the DB.
 */
window.Api = (function () {
  const cfg = window.WEDDING_CONFIG || {};
  const base = (cfg.supabaseUrl || "").replace(/\/+$/, "");
  const key = cfg.supabaseKey || "";
  const demo = !base || !key;
  const DEMO_KEY = "bankbam_demo_rsvps";

  /** Thai mobile → 0XXXXXXXXX (accepts +66 / 66 / dashes / spaces). Null if invalid. */
  function normalizeMobile(raw) {
    let s = String(raw || "").trim().replace(/[^\d+]/g, "");
    if (s.startsWith("+66")) s = "0" + s.slice(3);
    else if (s.startsWith("0066")) s = "0" + s.slice(4);
    else if (/^66\d{9}$/.test(s)) s = "0" + s.slice(2);
    return /^0[689]\d{8}$/.test(s) ? s : null;
  }

  /** Label for a side/group key in the given language ("th" or "en"). */
  function groupLabel(side, key, lang) {
    const list = ((cfg.guestGroups || {})[side]) || [];
    const g = list.find((x) => x.key === key);
    return g ? g[lang] || g.en : key || "";
  }

  function formatMobile(m) {
    return /^0\d{9}$/.test(m) ? m.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1-$2-$3") : m;
  }

  class ApiError extends Error {
    constructor(code, status) {
      super(code);
      this.code = code;
      this.status = status;
    }
  }

  async function request(path, { method = "GET", body, token } = {}) {
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    let res;
    try {
      res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw new ApiError("NETWORK", 0);
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.msg || data.error)) || "HTTP_" + res.status;
      throw new ApiError(String(msg), res.status);
    }
    return data;
  }

  // ---------- Demo storage ----------
  function demoLoad() {
    try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch (e) { return {}; }
  }
  function demoSave(all) { localStorage.setItem(DEMO_KEY, JSON.stringify(all)); }

  // ---------- Public API ----------
  async function submitRsvp({ name, mobile, side, group, attending, guestCount }) {
    if (demo) {
      await new Promise((r) => setTimeout(r, 500));
      const all = demoLoad();
      const now = new Date().toISOString();
      const existed = !!all[mobile];
      all[mobile] = {
        mobile,
        name,
        side,
        guest_group: group,
        attending,
        guest_count: attending ? guestCount : 0,
        created_at: existed ? all[mobile].created_at : now,
        updated_at: now,
      };
      demoSave(all);
      return existed ? "updated" : "created";
    }
    return request("/rest/v1/rpc/submit_rsvp", {
      method: "POST",
      body: { p_name: name, p_mobile: mobile, p_side: side, p_group: group, p_attending: attending, p_guest_count: guestCount },
    });
  }

  async function signIn(email, password) {
    if (demo) return { access_token: "demo", expires_at: Date.now() / 1000 + 86400, email };
    const data = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email, password },
    });
    return { access_token: data.access_token, expires_at: data.expires_at, email: data.user && data.user.email };
  }

  async function signOut(token) {
    if (demo || !token) return;
    try { await request("/auth/v1/logout", { method: "POST", token }); } catch (e) { /* ignore */ }
  }

  async function listRsvps(token) {
    if (demo) return Object.values(demoLoad()).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return request("/rest/v1/rsvps?select=*&order=updated_at.desc", { token });
  }

  return { demo, normalizeMobile, formatMobile, groupLabel, submitRsvp, signIn, signOut, listRsvps, ApiError };
})();
