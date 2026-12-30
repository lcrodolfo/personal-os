# Supabase backend setup

1. Create a Supabase project.
2. Run `schema.sql` in the SQL editor.
3. Configure Email/Password or OAuth authentication.
4. Copy the project URL and anon key into `.env.local`.
5. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the PWA.

The included tables and policies isolate Personal OS data by `auth.uid()`. Future migrations should add push subscriptions, Google Calendar sync state, OAuth token references, notification preferences, and AI audit policies.
