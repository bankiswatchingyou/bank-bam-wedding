# Bank & Bam — Wedding Invitation

A mobile-first invitation with RSVP for **Saturday 27 November 2027, 06:00–13:00 at Sailom Sangdad Homey Studio**.
Plain HTML/CSS/JS (no build step) and a Supabase database.

```
index.html              Invitation + RSVP form (Thai / English)
admin.html              Private guest list: total guests, search, CSV export
assets/js/config.js     ← the only file you must edit (Supabase keys, deadline)
assets/js/i18n.js       All Thai & English wording
assets/css/style.css    Theme (colours and fonts at the top)
assets/img/             Logo (SVG + PNG), favicon, link-preview image,
                        landscape.svg (sunrise drawing shown until you add a photo)
assets/bank-bam-wedding.ics   "Add to Apple/Outlook calendar" file
supabase/schema.sql     Database: table, security rules, submit_rsvp() function
```

## How it works

- Guests enter **name**, **mobile number**, **attending or not**, and **1 or 2 guests** (alone / with partner).
- The mobile number is the unique id. `+66 81 234 5678`, `081-234-5678` and `0812345678` are all saved as `0812345678`. Only Thai mobile numbers are accepted.
- Each guest also picks a side (Bank's or Bam's) and a group (e.g. high school friends). The guest list page shows how many guests are coming from each group.
- Sending again with the same number **updates** the guest's reply instead of adding a new one.
- "Can't make it" replies are saved with 0 guests, so you know who answered no.
- The form closes after the RSVP deadline (31 Oct 2027 by default). The database enforces the deadline as well.
- Guests can't read anyone else's data. Only emails you list in `wedding_admins` can open the guest list.

Without Supabase keys the site runs in **demo mode**: replies are saved in your own browser only. That lets you try everything first.

---

## 1. Try it locally

```bash
cd ~/Downloads/BankBamWedding && python3 -m http.server 8000
```

Open http://localhost:8000 (invitation) and http://localhost:8000/admin.html (guest list).

## 2. Set up Supabase (about 10 minutes, free)

1. Create a free account at https://supabase.com and click **New project**. Choose the **Singapore** region, which is closest to Thailand.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and click **Run**.
3. Open **Authentication → Users → Add user → Create new user**. Enter Bank's email and a password and tick **Auto Confirm User**. Do the same for Bam if you like.
4. Back in the SQL Editor, run this with your real emails:
   ```sql
   insert into public.wedding_admins (email) values
     ('bank@yourmail.com'),
     ('bam@yourmail.com')
   on conflict do nothing;
   ```
5. Recommended: **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**.
6. Open **Project Settings → API** (or **API Keys**). Copy the **Project URL** and the **anon / publishable** key into `assets/js/config.js`:
   ```js
   supabaseUrl: "https://xxxxxxxx.supabase.co",
   supabaseKey: "eyJhbGciOi…  or  sb_publishable_…",
   ```
   This key is meant to be public. **Never** paste the `service_role` / secret key into the site.

Submit a test RSVP, sign in at `/admin.html`, and confirm it appears. Delete test rows in **Table Editor → rsvps**.

## 3. Put it online (free)

The simplest option is **Netlify Drop**: go to https://app.netlify.com/drop and drag the whole `BankBamWedding` folder in. You get a link like `https://bank-bam.netlify.app` and can rename it in Site settings.
Vercel (`npx vercel` in the folder), Cloudflare Pages and GitHub Pages also work, because it's a static site.

After it's online:
- In `index.html`, change `<meta property="og:image" content="assets/img/og-image.png">` to the full URL, e.g. `https://bank-bam.netlify.app/assets/img/og-image.png`. This makes the link preview show the image in LINE, Messenger and WhatsApp.
- The invitation opens in English. To open it in Thai, send `https://…/?lang=th`. Guests can switch with the TH/EN button, and the site remembers their choice.

## 4. The guest list

Open `https://your-site/admin.html` and sign in with the email and password from step 2.3. The page shows:

- **Total guests coming** (the sum of 1s and 2s from people who are attending)
- How many replied yes, how many bring a partner, and how many can't come
- A searchable list with tap-to-call numbers
- **Export CSV**, which opens in Excel or Google Sheets with Thai names and leading zeros intact

You can also run this query in the Supabase SQL editor:
```sql
select sum(guest_count) as total_guests from public.rsvps;
```

## 5. Changing things

| What | Where |
|---|---|
| RSVP deadline | `rsvpDeadline` in `assets/js/config.js` **and** `v_deadline` in `supabase/schema.sql`. Re-run the `create or replace function public.submit_rsvp…` block after changing it. |
| Any wording (Thai/English) | `assets/js/i18n.js` |
| Guest groups (dropdown) | `guestGroups` in `assets/js/config.js`. Labels can be changed freely. If you add, remove or rename a `key`, also update the `guest_group_matches_side` check and the matching line in `submit_rsvp()` in `supabase/schema.sql`. |
| Pre-wedding photo on the first screen | Put the photo in `assets/img/` (a JPG around 2000px wide, under ~500 KB, loads fast on phones), then set `heroImage: "assets/img/your-photo.jpg"` in `assets/js/config.js`. The text turns white over a soft dark shade automatically. If faces get cut off on phones, change `heroPosition` (e.g. `"center top"` or `"30% center"`). Leave `heroImage` empty to show the sunrise drawing. |
| Colours / fonts | Variables at the top of `assets/css/style.css`: yellow and orange lead, with wisteria violet, brown, moss green and white. Headings use Cormorant Garamond, body text uses Jost, and Thai uses Noto Serif Thai / Noto Sans Thai. |
| Line drawings | The leaf sprig, ginkgo leaf, hills and wave are small `<symbol>` drawings at the top of `index.html`. |
| Logo | `assets/img/logo.svg`. `logo.png` is a ready-to-use version for printing or LINE. |
