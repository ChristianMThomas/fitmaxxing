import type { SupabaseClient } from '@supabase/supabase-js';
import type { Cloud, Remote } from './sync.ts';

const COLUMNS = 'state, revision';
const ALREADY_EXISTS = '23505';

/** Reads and writes the saves table in supabase/migrations. The database sets the owner and the revision. */
export const cloudSaves = (db: SupabaseClient, user: string): Remote => ({
  async read() {
    const { data, error } = await db.from('saves').select(COLUMNS).eq('user_id', user).maybeSingle<Cloud>();
    if (error) throw error;
    return data;
  },
  async create(state) {
    const { data, error } = await db.from('saves').insert({ state }).select(COLUMNS).single<Cloud>();
    if (error?.code === ALREADY_EXISTS) return null;
    if (error) throw error;
    return data;
  },
  async write(state, revision) {
    const { data, error } = await db.from('saves').update({ state }).eq('user_id', user).eq('revision', revision)
      .select(COLUMNS).maybeSingle<Cloud>();
    if (error) throw error;
    return data;
  },
});
