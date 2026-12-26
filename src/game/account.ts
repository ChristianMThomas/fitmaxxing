import { catchUp, migrate, newGame, type State } from './engine.ts';
import { type Cloud, keepCloud, keepPhone, type Link, type Remote, sync, type SyncResult } from './sync.ts';

export type User = { id: string; email: string | null };
export type Auth = {
  /** Null if the player closed the login sheet. */
  logIn: () => Promise<User | null>;
  /** Forgets the login on this phone. Works offline. */
  logOut: () => Promise<void>;
  /** Calls back when the server ends the login, for example after the account was deleted. */
  onEnded: (call: () => void) => () => void;
  saves: (user: User) => Remote;
};
export type Disk = {
  getItem: (key: string) => Promise<string | null>;
  multiSet: (pairs: [string, string][]) => Promise<void>;
};
type Meta = {
  user: User | null;
  link: Link | null;
  /** The player did something that is not in the account yet. */
  changed: boolean;
  /** Shows the logged out screen instead of the opening. */
  loggedOut: boolean;
};
export type Snapshot = Meta & {
  state: State;
  status: 'idle' | 'saving' | 'offline' | 'updateApp';
  /** The account's copy, while the player has to pick between it and this phone's. */
  question: Cloud | null;
};
export type LoginResult = 'ok' | 'cancelled' | 'offline' | 'updateApp' | 'failed';

export const GAME_KEY = 'fitmaxxing.v1', META_KEY = 'fitmaxxing.account.v1';
const NO_ACCOUNT: Meta = { user: null, link: null, changed: false, loggedOut: false };
const ROUNDS = 5;

/** Holds the game on this phone, and keeps it in step with the account when there is one. */
export class GameStore {
  private snap: Snapshot;
  private disk: Disk;
  private auth: Auth | null;
  private today: (offset?: number) => string;
  private listeners = new Set<() => void>();
  private writes: Promise<unknown> = Promise.resolve();
  private running: Promise<boolean> | null = null;
  /** Someone who is logging in, until their progress has arrived. */
  private pending: User | null = null;
  private edits = 0;

  private constructor(disk: Disk, auth: Auth | null, today: (offset?: number) => string, state: State, meta: Meta) {
    this.disk = disk;
    this.auth = auth;
    this.today = today;
    this.snap = { ...meta, state, status: 'idle', question: null };
    auth?.onEnded(() => this.ended());
  }

  static async open(disk: Disk, auth: Auth | null, today: (offset?: number) => string): Promise<GameStore> {
    // Storage can be blocked in a browser preview. Start fresh instead of failing.
    const read = async (key: string) => { try { return JSON.parse((await disk.getItem(key)) ?? 'null'); } catch { return null; } };
    const [raw, meta] = await Promise.all([read(GAME_KEY), read(META_KEY)]);
    const saved = migrate(raw);
    if (!saved) return new GameStore(disk, auth, today, newGame(today()), { ...NO_ACCOUNT, ...meta, link: null, changed: false });
    return new GameStore(disk, auth, today, catchUp(saved, today(saved.dayOffset)), { ...NO_ACCOUNT, ...meta });
  }

  get = () => this.snap;
  subscribe = (call: () => void) => { this.listeners.add(call); return () => { this.listeners.delete(call); }; };

  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    const { state, user, link, changed, loggedOut } = this.snap;
    const pairs: [string, string][] = [[GAME_KEY, JSON.stringify(state)], [META_KEY, JSON.stringify({ user, link, changed, loggedOut })]];
    this.writes = this.writes.then(() => this.disk.multiSet(pairs)).catch(() => {});
    this.listeners.forEach((call) => call());
  }
  /** Resolves once everything so far is on the disk. */
  written = () => this.writes;

  /** Something the player did. */
  update = (f: (s: State) => State) => {
    const state = f(this.snap.state);
    if (state === this.snap.state) return;
    this.edits++;
    this.set({ state, changed: true });
  };
  reset = () => this.update(() => newGame(this.today()));
  /** Opens the new day when there is one. Not a change by the player, so it does not count as one. */
  tick = () => {
    const state = catchUp(this.snap.state, this.today(this.snap.state.dayOffset));
    if (state !== this.snap.state) this.set({ state });
  };

  /** True once the phone and the account match. */
  syncNow = (): Promise<boolean> => (this.running ??= this.run().finally(() => { this.running = null; }));

  private async run(): Promise<boolean> {
    const who = () => this.pending ?? this.snap.user, user = who();
    if (!this.auth || !user || this.snap.question) return false;
    this.set({ status: 'saving' });
    try {
      const remote = this.auth.saves(user);
      for (let i = 0; i < ROUNDS; i++) {
        const { state, link, changed } = this.snap, edits = this.edits;
        const result = await sync({ state, link, changed }, user.id, remote);
        if (who()?.id !== user.id) return false;
        // The player did something while newer progress was loading, so look again instead of replacing it.
        if (result.kind === 'done' && result.state !== state && edits !== this.edits) continue;
        if (!this.accept(result, state, edits)) return false;
        if (!this.snap.changed) return true;
      }
    } catch { /* Offline, or the server refused. The phone still has everything, and tries again later. */ }
    if (who()?.id === user.id) this.set({ status: 'offline' });
    return false;
  }

  private accept(result: SyncResult, sent: State, edits: number): boolean {
    if (result.kind === 'updateApp') { this.set({ status: 'updateApp', question: null }); return false; }
    if (result.kind === 'choose') { this.set({ status: 'idle', question: result.cloud }); return false; }
    const { state, link } = result;
    if (state === sent) this.set({ link, changed: edits !== this.edits, status: 'idle', question: null });
    else this.set({ state: catchUp(state, this.today(state.dayOffset)), link, changed: false, status: 'idle', question: null });
    return true;
  }

  /** Answers the question. False if it could not be saved, and then the question stays. */
  choose = async (keep: 'phone' | 'account'): Promise<boolean> => {
    const { question, user, state, link, changed } = this.snap;
    if (!this.auth || !question || !user) return false;
    const edits = this.edits;
    try {
      const result = keep === 'account' ? keepCloud(question, user.id) : await keepPhone({ state, link, changed }, question, user.id, this.auth.saves(user));
      if (this.snap.user?.id !== user.id) return false;
      return this.accept(result, state, edits);
    } catch { return false; }
  };
  /** Leaves both copies as they are and goes back to being a guest. */
  decideLater = async () => {
    this.set({ user: null, question: null, status: 'idle' });
    await this.auth?.logOut().catch(() => {});
  };

  /** Only counts as logged in once the account's progress has been checked, so nobody starts over by accident. */
  logIn = async (): Promise<LoginResult> => {
    if (!this.auth || this.pending) return 'failed';
    try {
      this.pending = await this.auth.logIn();
      if (!this.pending) return 'cancelled';
      const user = this.pending, ok = await this.syncNow();
      if (ok || this.snap.question) { this.set({ user, loggedOut: false }); return 'ok'; }
      const why = this.snap.status === 'updateApp' ? 'updateApp' : 'offline';
      this.set({ status: 'idle' });
      await this.auth.logOut().catch(() => {});
      return why;
    } catch { return 'failed'; } finally { this.pending = null; }
  };

  /** Uploads, then clears this phone. False if the upload failed: nothing is cleared unless `anyway` is set. */
  logOut = async (anyway = false): Promise<boolean> => {
    if (!anyway && !(await this.syncNow())) return false;
    this.set({ ...NO_ACCOUNT, loggedOut: true, state: newGame(this.today()), status: 'idle', question: null });
    await this.auth?.logOut().catch(() => {});
    return true;
  };
  startNew = () => this.set({ loggedOut: false });

  /** The progress stays on the phone, and `link` stays so logging back in continues where it was. */
  private ended() {
    if (this.snap.user) this.set({ user: null, question: null, status: 'idle' });
  }
}
