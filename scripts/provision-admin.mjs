/**
 * Secure First-Admin Provisioning Script (Server/CLI Only)
 * Usage:
 *   node --env-file=.env.local scripts/provision-admin.mjs <email> <password> [full_name]
 */
import { createClient } from "@supabase/supabase-js";

const [, , emailArg, passwordArg, fullNameArg] = process.argv;

if (!emailArg || !passwordArg) {
  console.error(
    "Usage: node --env-file=.env.local scripts/provision-admin.mjs <email> <password> [full_name]"
  );
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

if (!url || !secretKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY/SUPABASE_SECRET_KEY in environment."
  );
  process.exit(1);
}

if (anonKey && secretKey === anonKey) {
  console.error(
    "Configuration error: SUPABASE_SERVICE_ROLE_KEY must not be the public/anon key."
  );
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findAuthUserByEmail(email) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      throw new Error(`Failed to list auth users: ${error.message}`);
    }

    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match;

    if (data.users.length < perPage) return null;
    page += 1;
  }
}

async function main() {
  const email = emailArg.trim().toLowerCase();
  const fullName = fullNameArg?.trim() || "SiteCheck Administrator";

  let authUser = await findAuthUserByEmail(email);

  if (!authUser) {
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password: passwordArg,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
    if (createError || !created.user) {
      throw new Error(
        `Failed to create auth user: ${createError?.message || "unknown error"}`
      );
    }
    authUser = created.user;
    console.log(`Created Supabase Auth user: ${authUser.id}`);
  } else {
    console.log(`Reusing existing Supabase Auth user: ${authUser.id}`);
  }

  const { error: upsertError } = await supabase.from("admin_users").upsert(
    {
      auth_user_id: authUser.id,
      email,
      full_name: fullName,
      role: "super_admin",
      is_active: true,
    },
    { onConflict: "auth_user_id" }
  );

  if (upsertError) {
    throw new Error(
      `Failed to provision admin_users row: ${upsertError.message}`
    );
  }

  console.log(
    `Provisioned active super_admin in public.admin_users for ${email}.`
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
