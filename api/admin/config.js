import { json } from "../_lib/supabase.js";

function legacyKeyRole(key) {
  const payload = key.split(".")[1];
  if (!payload) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).role;
  } catch {
    return null;
  }
}

function isPublicSupabaseKey(key) {
  return (
    key.startsWith("sb_publishable_") ||
    (key.startsWith("eyJ") && legacyKeyRole(key) === "anon")
  );
}

export default function handler(req, res) {
  if (req.method !== "GET") {
    return json(res, 405, { error: "Method not allowed." });
  }

  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return json(res, 500, {
      error:
        "Admin sign-in is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel, then redeploy.",
    });
  }
  if (!isPublicSupabaseKey(SUPABASE_ANON_KEY)) {
    return json(res, 500, {
      error:
        "SUPABASE_ANON_KEY must be the Supabase Publishable key or legacy anon/public key. Secret and service_role keys must never be used for browser sign-in.",
    });
  }

  res.setHeader("Cache-Control", "no-store");
  return json(res, 200, {
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
  });
}
