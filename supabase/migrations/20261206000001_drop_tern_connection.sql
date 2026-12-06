-- Elysia moved to its own Supabase project, away from Tern's tables, so "Send to Tern" is gone.
alter table elysia.user_settings drop column if exists tern_enabled;
