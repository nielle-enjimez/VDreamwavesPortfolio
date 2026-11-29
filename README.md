# Admin add-on: one file (`admin.js`) for your existing site

Your site: https://nielle-enjimez.github.io/VDreamwavesPortfolio/

This adds a working **Admin** entry to your three-line menu. Real Supabase login, database and image storage. Only your admin account can edit. Visitors can only read.

## Before you start (Supabase, one time)
Do steps 1 to 5 of `SETUP.md` (create project, run `supabase/setup.sql`, turn off sign-ups, create your admin user with your Gmail + password, then run `supabase/make_admin_ready.sql`).

## Install (3 small steps)
1. Open `admin.js` in Notepad. At the very top, replace the two `PASTE_...` values with your Supabase **Project URL** and **anon public key** (never the service_role key). Save.
2. In your GitHub repo click **Add file > Upload files**, drag in **admin.js**, and click **Commit changes**.
3. Connect it to your page: in the repo open `index.html`, click the pencil icon, and find the **very last** `</body>` near the end of the file. Paste this line just above it, then **Commit changes**:

```html
<script src="admin.js"></script>
```

If GitHub will not open `index.html` for editing because it is too big: download it, open it in Notepad, press Ctrl+F, search `</body>`, paste the line above the last one, save, and upload the file again.

Wait about a minute and hard-refresh your site.

## Use it
1. Tap the **three-line menu**, then **Admin**.
2. Sign in with your Gmail and password.
3. First time only: click **Save built-in content to Supabase**. It stores your current works, images, About, Skills and Contact.
4. Then use the tabs: **Works** (add, edit, delete, hide/publish, reorder, upload images), **About**, **Skills**, **Contact**. Click **Save changes** and the public site updates.
5. Click **Sign out** when you are done.

## Notes
- Visitors who tap **Admin** only see a sign-in form. The security rules live in Supabase, not in the page.
- Until you press Save the first time, visitors keep seeing the works already built into your page.
- Works you hide or delete stay hidden or deleted for visitors.
- Do not use this add-on together with the all-in-one `index.html` from the other download. That one already has the admin built in.
