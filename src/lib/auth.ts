import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import * as Apple from 'expo-apple-authentication';
import { AppState } from 'react-native';
import type { Auth } from '../game/account';
import { cloudSaves } from '../game/cloud';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const TIMEOUT_MS = 15000;

/** Gives up on a dead connection, so a save never hangs. */
const timedFetch: typeof fetch = async (input, init) => {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try { return await fetch(input, { ...init, signal: stop.signal }); } finally { clearTimeout(timer); }
};

function connect(projectUrl: string, publishableKey: string): Auth {
  const db = createClient(projectUrl, publishableKey, {
    auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    global: { fetch: timedFetch },
  });
  AppState.addEventListener('change', (a) => { if (a === 'active') db.auth.startAutoRefresh(); else db.auth.stopAutoRefresh(); });
  return {
    async logIn() {
      let token: string | null;
      try {
        token = (await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.EMAIL] })).identityToken;
      } catch (e) {
        if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
        throw e;
      }
      if (!token) throw new Error('Apple sent no identity token');
      const { data, error } = await db.auth.signInWithIdToken({ provider: 'apple', token });
      if (error) throw error;
      return { id: data.user.id, email: data.user.email ?? null };
    },
    async logOut() {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
    onEnded(call) {
      const { data } = db.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') call(); });
      return () => data.subscription.unsubscribe();
    },
    saves: (user) => cloudSaves(db, user.id),
  };
}

/** Null when the app was built without Supabase settings. Everything but login still works. */
export const auth: Auth | null = url && key ? connect(url, key) : null;
