import { migrate, type State } from './engine.ts';

// Decides which copy of the game wins when the phone and the account differ. No network code here, so it can be tested.

export type Cloud = { state: State; revision: number };
/** The account's saved game. Every call throws if the network or server fails. */
export type Remote = {
  read: () => Promise<Cloud | null>;
  /** Null if the account already has a save. */
  create: (state: State) => Promise<Cloud | null>;
  /** Null if the save is no longer at this revision, because another phone saved first. */
  write: (state: State, revision: number) => Promise<Cloud | null>;
};
/** What this phone remembers about its last sync. */
export type Link = { user: string; revision: number };
export type Phone = {
  state: State;
  link: Link | null;
  /**
   * True once the player has done something since the last sync. A new day opening by itself must not count:
   * it works out the same on every phone, and counting it would make an unused phone ask which save to keep.
   */
  changed: boolean;
};
export type SyncResult =
  | { kind: 'done'; state: State; link: Link }
  /** Both copies have progress the other lacks, so the player has to pick. */
  | { kind: 'choose'; cloud: Cloud }
  /** The account was saved by a newer version of the app. */
  | { kind: 'updateApp' };

const TRIES = 3;

/** Compares by content, because the database does not keep the order of keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>, keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
}

/** Brings the phone and the account together. Run `catchUp` on the state it returns, so missed days count. */
export async function sync(phone: Phone, user: string, remote: Remote): Promise<SyncResult> {
  const { state, changed } = phone;
  const known = phone.link?.user === user ? phone.link.revision : null;
  const done = (c: Cloud): SyncResult => ({ kind: 'done', state: c.state, link: { user, revision: c.revision } });

  for (let i = 0; i < TRIES; i++) {
    const found = await remote.read();
    if (!found) {
      const made = await remote.create(state);
      if (made) return done({ state, revision: made.revision });
      continue;
    }
    // An older save is brought up to date. One this app doesn't know must come from a newer app.
    const current = migrate(found.state);
    if (!current) return { kind: 'updateApp' };
    const cloud: Cloud = { state: current, revision: found.revision };
    if (same(state, cloud.state)) return done(cloud);

    let upload: boolean;
    if (known === null) {
      // First time on this account. A side that never finished setup has nothing to lose.
      if (state.phase !== 'app') return done(cloud);
      if (cloud.state.phase === 'app') return { kind: 'choose', cloud };
      upload = true;
    } else {
      upload = changed;
      if (changed && cloud.revision !== known) return { kind: 'choose', cloud };
    }
    if (!upload) return done(cloud);
    const saved = await remote.write(state, cloud.revision);
    if (saved) return done({ state, revision: saved.revision });
    // Another phone saved in between, so look again.
  }
  throw new Error('The save kept changing on another phone');
}

/** The player picked this phone. Asks again if the account changed while they were choosing. */
export async function keepPhone(phone: Phone, seen: Cloud, user: string, remote: Remote): Promise<SyncResult> {
  const saved = await remote.write(phone.state, seen.revision);
  if (saved) return { kind: 'done', state: phone.state, link: { user, revision: saved.revision } };
  return sync({ ...phone, link: { user, revision: seen.revision }, changed: true }, user, remote);
}

/** The player picked the account. */
export const keepCloud = (seen: Cloud, user: string): SyncResult =>
  ({ kind: 'done', state: seen.state, link: { user, revision: seen.revision } });
