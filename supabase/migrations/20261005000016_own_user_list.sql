-- elysia.users holds only people who use Elysia. Until now every sign-up in the shared project
-- (Tern's and Lichen's too) was copied in, email and all, where find_user_by_email could see it.
-- Now the app adds whoever opens it signed in, through join_elysia.

begin;

-- Takes the elysia_on_auth_user_created trigger on auth.users with it.
drop function if exists elysia.sync_auth_users_to_users() cascade;

-- This policy let any signed-in user add themselves with any email. The app never used it.
drop policy if exists "Allow inserts from Supabase" on elysia.users;

-- The email comes from the account itself, so nobody can claim someone else's. Someone who changed
-- their email may still hold it here; they get their current one when they next open Elysia.
create or replace function elysia.join_elysia() returns void
language sql security definer set search_path = '' as $$
  update elysia.users u set email = u.id::text
  from auth.users a
  where a.id = (select auth.uid()) and u.email = a.email and u.id <> a.id;

  insert into elysia.users as u (id, email, display_name, profile_image)
  select a.id, a.email, a.raw_user_meta_data->>'display_name', a.raw_user_meta_data->>'profile_image'
  from auth.users a
  where a.id = (select auth.uid()) and a.email is not null
  on conflict (id) do update set email = excluded.email where u.email <> excluded.email;
$$;
revoke execute on function elysia.join_elysia() from public, anon;
grant execute on function elysia.join_elysia() to authenticated;

-- Only the copy in this list goes; nobody's login or data in another app is touched.
delete from elysia.users u
where not exists (select 1 from elysia.recipes x where x.user_id = u.id)
  and not exists (select 1 from elysia.collections x where x.user_id = u.id)
  and not exists (select 1 from elysia.shopping_list_items x where x.user_id = u.id)
  and not exists (select 1 from elysia.user_settings x where x.user_id = u.id)
  and not exists (select 1 from elysia.recipe_to_users x where x.user_id = u.id)
  and not exists (select 1 from elysia.collection_to_users x where x.user_id = u.id);

commit;
