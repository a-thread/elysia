import { supabaseWithAbort } from "@shared/services/SupabaseWithAbort";

const findByEmail = async (email: string) => {
  return await supabaseWithAbort.request(
    `findByEmail-${email}`,
    async (client) => {
      // elysia.users is not readable by arbitrary users; this RPC does an exact,
      // signed-in-only lookup and returns just the id and display name.
      const { data, error } = await client
        .rpc("find_user_by_email", { p_email: email })
        .maybeSingle<{ id: string; display_name: string | null }>();

      if (error || !data?.id) {
        throw new Error("User not found.");
      }

      return {
        ...data,
        display_name: data.display_name || email,
      };
    }
  );
};

const getSession = async () => {
  return await supabaseWithAbort.request("getSession", async (client) => {
    const {
      data: { session },
      error
    } = await client.auth.getSession();
    if (error) throw new Error(`Failed to sign in: ${error.message}`);
    return session
  });
};

const signIn = async (email: string, password: string) => {
  return await supabaseWithAbort.request("signIn", async (client) => {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`Failed to sign in: ${error.message}`);
  });
};

const signUp = async (email: string, password: string) => {
  return await supabaseWithAbort.request("signUp", async (client) => {
    // Without a redirect, Supabase uses the shared project's Site URL, and the auth-email
    // hook can't tell the email is Elysia's.
    const { error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/elysia/` },
    });
    if (error) throw new Error(`Failed to sign up: ${error.message}`);
  });
};

/** Adds the signed-in user to Elysia's user list, or updates their email on it. */
const joinElysia = async () => {
  return await supabaseWithAbort.request("joinElysia", async (client) => {
    const { error } = await client.rpc("join_elysia");
    if (error) throw new Error(`Failed to join Elysia: ${error.message}`);
  });
};

const resetPassword = async (email: string, redirectTo: string) => {
  return await supabaseWithAbort.request("resetPassword", async (client) => {
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) throw new Error(`Failed to reset password: ${error.message}`);
  });
};

const updatePassword = async (newPassword: string) => {
  return await supabaseWithAbort.request("updatePassword", async (client) => {
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw new Error(`Failed to update password: ${error.message}`);
  });
};

const signOut = async () => {
  return await supabaseWithAbort.request("signOut", async (client) => {
    const { error } = await client.auth.signOut();
    if (error) throw new Error("Failed to sign out.");
  });
};

const getRedirectURL = () => {
  let url =
    import.meta.env.VITE_DEPLOY_URL ||
    window.location.origin + '/';
  // Ensure trailing slash
  url = url.endsWith('/') ? url : `${url}/`;
  return url;
}

const signInWithProvider = async (
  provider: "google" | "github",
) => {
  return await supabaseWithAbort.request(`signInWith${provider}`, async (client) => {
    const { data, error } = await client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: getRedirectURL(),
      },
    });
    if (error) throw new Error(`OAuth error (${provider}): ${error.message}`);
    return data;
  });
};


export const UserService = {
  signIn,
  signInWithProvider,
  signUp,
  signOut,
  joinElysia,
  resetPassword,
  updatePassword,
  getSession,
  findByEmail,
};
