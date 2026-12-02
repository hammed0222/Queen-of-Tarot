QUEEN OF TAROT — SUPABASE VERSION

FILES
- index.html: booking page and admin login/dashboard
- style.css: responsive styling
- script.js: validation, Supabase booking submission, admin login, search, delete, JSON export
- data.json: empty sample array (not used for live storage)
- supabase-setup.sql: database table and security policies

SETUP
1. Create a project at https://supabase.com/.
2. Open SQL Editor and run all of supabase-setup.sql.
3. In Supabase Project Settings / API, copy the Project URL and publishable key.
4. In script.js replace YOUR_SUPABASE_PROJECT_URL and YOUR_SUPABASE_PUBLISHABLE_KEY.
   Use the publishable key only. NEVER use a service_role or secret key in browser code.
5. In Supabase Authentication, create an admin user with email and password.
6. Set that user's app_metadata to {"role":"admin"} using a trusted admin method.
   Do not set this in user-editable user_metadata. Never expose a service-role key in this website.
7. Sign out and sign in again so the refreshed access token includes the admin role.
8. Test a booking. Then use Admin Login on the website to view and manage records.
9. Upload the project files to the root of your GitHub repository and enable GitHub Pages.

SECURITY
- Anonymous visitors can submit (INSERT) bookings only.
- Anonymous visitors cannot read or delete bookings.
- Only authenticated users with app_metadata.role = admin can read/delete rows under the supplied RLS policies.
- Keep administrator credentials private; use a strong unique password and MFA where available.
- Supabase is a cloud database, not a folder on your computer. Use its dashboard or the admin JSON export to retrieve records.
