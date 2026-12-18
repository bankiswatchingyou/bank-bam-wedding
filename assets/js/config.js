/*
 * Site settings — the only file you need to edit.
 *
 * supabaseUrl / supabaseKey: Supabase → Project Settings → API.
 *   Use the "anon" / "publishable" key. It is safe to publish: guests can only
 *   call submit_rsvp(), and only the emails in wedding_admins can read RSVPs.
 *   Leave both empty to run in demo mode (RSVPs are kept in this browser only).
 */
window.WEDDING_CONFIG = {
  supabaseUrl: "",
  supabaseKey: "",

  // Full-screen photo on the first screen. Put your pre-wedding photo in
  // assets/img/ and write its path here, e.g. "assets/img/hero.jpg".
  // Leave empty to show the sunrise landscape drawing instead.
  // heroPosition picks which part of the photo stays visible on phones,
  // e.g. "center", "center top", "30% center".
  heroImage: "",
  heroPosition: "center",

  // Guest groups for the "How do you know us?" dropdown, per side.
  // The keys (rj, swu, …) are what gets saved. If you add, remove or rename a
  // key, change the guest_group_matches_side check and submit_rsvp() in
  // supabase/schema.sql to match. Labels can be changed freely.
  guestGroups: {
    groom: [
      { key: "rj", th: "เพื่อนมัธยม (RJ)", en: "High school friends (RJ)" },
      { key: "swu", th: "เพื่อนมหาลัย (SWU)", en: "University friends (SWU)" },
      { key: "work", th: "เพื่อนที่ทำงาน (TTB, SCB, SCBX)", en: "Work friends (TTB, SCB, SCBX)" },
      { key: "wat", th: "Work & Travel (Cedar Point)", en: "Work & Travel (Cedar Point)" },
      { key: "family", th: "ญาติ", en: "Family" },
      { key: "other", th: "อื่นๆ", en: "Other" },
    ],
    bride: [
      { key: "act", th: "เพื่อนมัธยม (ACT)", en: "High school friends (ACT)" },
      { key: "tu", th: "เพื่อนมหาลัย (TU)", en: "University friends (TU)" },
      { key: "wat", th: "Work & Travel (Cedar Point)", en: "Work & Travel (Cedar Point)" },
      { key: "family", th: "ญาติ", en: "Family" },
      { key: "other", th: "อื่นๆ", en: "Other" },
    ],
  },

  // Keep rsvpDeadline in sync with v_deadline in supabase/schema.sql
  rsvpDeadline: "2027-10-31T23:59:59+07:00",

  eventStart: "2027-11-27T06:00:00+07:00",
  eventEnd: "2027-11-27T13:00:00+07:00",

  venueName: "Sailom Sangdad Homey Studio",
  venueLat: 13.8447731,
  venueLng: 100.64823,
  mapsUrl:
    "https://www.google.com/maps/place/Sailom+Sangdad+Homey+Studio/@13.8447731,100.6456551,17z/data=!3m1!4b1!4m6!3m5!1s0x311d632846750029:0xdb609a0841af2afe!8m2!3d13.8447731!4d100.64823!16s%2Fg%2F11fmrkgwqs",
};
