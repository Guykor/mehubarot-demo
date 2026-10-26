/**
 * RLS spot-check for חיבורימות.
 *
 * Verifies that a signed-in user CANNOT read another (non-connected) user's
 * sensitive profile fields (email / phone).
 *
 * Usage:
 *   QA_URL=https://<your>.supabase.co \
 *   QA_ANON_KEY=<anon key> \
 *   QA_USER_A_EMAIL=... QA_USER_A_PASSWORD=... \
 *   QA_USER_B_EMAIL=... QA_USER_B_PASSWORD=... \
 *   QA_USER_A_ID=<uuid of user A> \
 *   node scripts/qa/rls-check.mjs
 *
 * Users A and B must be existing accounts that are NOT connected.
 */
import { createClient } from "@supabase/supabase-js";

const {
  QA_URL,
  QA_ANON_KEY,
  QA_USER_A_EMAIL,
  QA_USER_A_PASSWORD,
  QA_USER_A_ID,
  QA_USER_B_EMAIL,
  QA_USER_B_PASSWORD,
} = process.env;

const required = {
  QA_URL,
  QA_ANON_KEY,
  QA_USER_A_EMAIL,
  QA_USER_A_PASSWORD,
  QA_USER_A_ID,
  QA_USER_B_EMAIL,
  QA_USER_B_PASSWORD,
};
const missing = Object.entries(required)
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (missing.length) {
  console.error("Missing env vars:", missing.join(", "));
  process.exit(2);
}

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  const tag = ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
  console.log(`${tag} ${name}${detail ? ` — ${detail}` : ""}`);
  ok ? pass++ : fail++;
}

async function signIn(email, password) {
  const client = createClient(QA_URL, QA_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign-in ${email} failed: ${error.message}`);
  return { client, session: data.session };
}

async function main() {
  const b = await signIn(QA_USER_B_EMAIL, QA_USER_B_PASSWORD);

  const { data: bReadsA, error: readErr } = await b.client
    .from("profiles")
    .select("id, email, phone, display_name")
    .eq("id", QA_USER_A_ID)
    .maybeSingle();

  check(
    "B can query profiles table (RLS not fully blocking)",
    !readErr,
    readErr?.message,
  );
  if (bReadsA) {
    check("B cannot see A's email", !bReadsA.email, `got: ${bReadsA.email}`);
    check("B cannot see A's phone", !bReadsA.phone, `got: ${bReadsA.phone}`);
    check(
      "B can see A's display_name (non-sensitive)",
      !!bReadsA.display_name,
      bReadsA.display_name,
    );
  } else {
    check("B received no row for A (either RLS-blocked or filtered)", true);
  }

  const a = await signIn(QA_USER_A_EMAIL, QA_USER_A_PASSWORD);
  const { data: aReadsSelf } = await a.client
    .from("profiles")
    .select("email, phone")
    .eq("id", QA_USER_A_ID)
    .maybeSingle();
  check(
    "A CAN see own email",
    !!aReadsSelf?.email,
    aReadsSelf?.email ? "ok" : "missing",
  );

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
