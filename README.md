# Apex University: login and applicant registration (React + Supabase)

## Set up
1. Create a free project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`.
3. Authentication > URL Configuration: set Site URL to `http://localhost:5173` and add
   `http://localhost:5173/**` to the redirect URLs.
4. Copy `.env.example` to `.env.local` and add your Project URL and publishable key.
   Never put the secret / service_role key in this app.
5. `npm install` then `npm run dev` (Node 20.19+ or 22+).

## Test
Register, confirm by email, log in, log out, then try "Forgot password".
Supabase's built-in email sender is for testing only and is tightly rate limited.

## Notes
- New sign-ups are always `applicant`. Change other users' roles in the Table Editor.
- Login uses email. Username login would need extra server code.
- ID numbers and addresses are personal information under POPIA. Use made-up data while testing.
  The sign-up details are also kept in the auth user's metadata; review that before going live.

Yes
