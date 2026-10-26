// Demo-only replacement for the backend client (wired in via a Vite alias).
// Every call resolves locally with empty data, so the demo never touches the network.
import { DEMO } from "@/lib/demo";

const demoUser = { id: DEMO.userId, email: DEMO.email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: { full_name: "משתמש/ת דמו" }, created_at: "2026-10-18T08:00:00.000Z" };
const demoSession = { access_token: "demo", refresh_token: "demo", token_type: "bearer", expires_in: 3600, expires_at: 9999999999, user: demoUser };

function builder() {
  let single = false;
  const result = () => Promise.resolve({ data: single ? null : [], error: null, count: 0 });
  const proxy: any = new Proxy(function () {}, {
    get(_t, prop) {
      if (prop === "then") return (res: any, rej: any) => result().then(res, rej);
      if (prop === "single" || prop === "maybeSingle") return () => { single = true; return proxy; };
      return () => proxy;
    },
  });
  return proxy;
}

const noopChannel: any = { on: () => noopChannel, subscribe: () => noopChannel, unsubscribe: () => {} };

export const supabase: any = {
  from: () => builder(),
  rpc: () => builder(),
  rest: { headers: {} },
  channel: () => noopChannel,
  removeChannel: () => {},
  functions: { invoke: async () => ({ data: null, error: { message: "לא זמין בגרסת הדמו" } }) },
  storage: {
    from: () => ({
      upload: async () => ({ data: null, error: { message: "לא זמין בגרסת הדמו" } }),
      list: async () => ({ data: [], error: null }),
      remove: async () => ({ data: [], error: null }),
      getPublicUrl: () => ({ data: { publicUrl: "" } }),
      createSignedUrl: async () => ({ data: null, error: { message: "demo" } }),
    }),
  },
  auth: {
    getSession: async () => ({ data: { session: demoSession }, error: null }),
    getUser: async () => ({ data: { user: demoUser }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({ data: null, error: new Error("לא זמין בגרסת הדמו") }),
    signUp: async () => ({ data: null, error: new Error("לא זמין בגרסת הדמו") }),
    updateUser: async () => ({ data: null, error: new Error("לא זמין בגרסת הדמו") }),
    resetPasswordForEmail: async () => ({ data: null, error: new Error("לא זמין בגרסת הדמו") }),
  },
};

export const demoAuth = { user: demoUser, session: demoSession };
