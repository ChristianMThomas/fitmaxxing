import { addDays, catchUp, migrate, newGame, reachSteps, type State, STEP_GOAL } from './engine.ts';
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
export type Steps = {
  /** 'ask' until the player has answered Apple's permission screen. Apple never says what they answered. */
  status: () => Promise<'none' | 'ask' | 'on'>;
  connect: () => Promise<void>;
  /** Steps on each date since `from`. Days without steps can be missing. */
  read: (from: string) => Promise<Record<string, number>>;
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
  health: 'none' | 'ask' | 'on';
  /** Null when steps are ticked by hand. Kept out of `state`, so the count never leaves this phone. */
  stepsToday: number | null;
  /** Yesterday's steps gave a new rank while the app was closed. */
  rankedOvernight: boolean;
};
export type LoginResult = 'ok' | 'cancelled' | 'offline' | 'updateApp' | 'failed';

export const GAME_KEY = 'fitmaxxing.v1', META_KEY = 'fitmaxxing.account.v1';
const NO_ACCOUNT: Meta = { user: null, link: null, changed: false, loggedOut: false };
const ROUNDS = 5;
/** How far back to look for steps, how long to wait for them, and how often to retry before opening a new day without them. */
const STEP_DAYS = 30, STEPS_WAIT_MS = 3000, STEP_TRIES = 3;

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
  private steps: Steps | null;
  /** Steps by real date. */
  private walked: Record<string, number> = {};
  private missed = 0;

  private constructor(disk: Disk, auth: Auth | null, today: (offset?: number) => string, steps: Steps | null, state: State, meta: Meta) {
    this.disk = disk;
    this.auth = auth;
    this.today = today;
    this.steps = steps;
    this.snap = { ...meta, state, status: 'idle', question: null, health: 'none', stepsToday: null, rankedOvernight: false };
    auth?.onEnded(() => this.ended());
  }

  static async open(disk: Disk, auth: Auth | null, today: (offset?: number) => string, steps: Steps | null = null): Promise<GameStore> {
    // Storage can be blocked in a browser preview. Start fresh instead of failing.
    const read = async (key: string) => { try { return JSON.parse((await disk.getItem(key)) ?? 'null'); } catch { return null; } };
    const [raw, meta] = await Promise.all([read(GAME_KEY), read(META_KEY)]);
    const saved = migrate(raw);
    const store = saved
      ? new GameStore(disk, auth, today, steps, saved, { ...NO_ACCOUNT, ...meta })
      : new GameStore(disk, auth, today, steps, newGame(today()), { ...NO_ACCOUNT, ...meta, link: null, changed: false });
    store.missed = STEP_TRIES;
    await store.tick();
    return store;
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
  /** Opens the new day when there is one, after counting the last steps of the old one. */
  tick = async () => {
    if (this.steps && !(await this.readSteps(this.steps))) return;
    const before = this.snap.state, { state, earned } = this.bringUp(before);
    const stepsToday = this.snap.health === 'on' ? this.stepsOn(state) : null;
    if (state === before && stepsToday === this.snap.stepsToday) return;
    // A new day by itself is not a change by the player, but steps are.
    if (earned) this.edits++;
    this.set({
      state, stepsToday, changed: this.snap.changed || earned,
      rankedOvernight: this.snap.rankedOvernight || (state.today !== before.today && state.rank > before.rank),
    });
  };
  private stepsOn = (s: State) => this.walked[addDays(s.today, -s.dayOffset)] ?? 0;
  private bringUp(s: State): { state: State; earned: boolean } {
    let earned = false;
    const state = catchUp(s, this.today(s.dayOffset), (day) => {
      const next = this.stepsOn(day) >= STEP_GOAL ? reachSteps(day) : day;
      earned ||= next !== day;
      return next;
    });
    return { state, earned };
  }
  /** False while a new day should wait, because steps can't be read when the phone is locked. */
  private async readSteps(steps: Steps): Promise<boolean> {
    const { today, dayOffset } = this.snap.state;
    const real = addDays(today, -dayOffset), oldest = addDays(this.today(), -STEP_DAYS);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('Apple Health took too long')), STEPS_WAIT_MS); });
    const read = async () => {
      const health = await steps.status();
      return { health, walked: health === 'on' ? await steps.read(real < oldest ? oldest : real) : {} };
    };
    try {
      const { health, walked } = await Promise.race([read(), late]);
      this.walked = walked;
      this.missed = 0;
      if (health !== this.snap.health) this.set({ health });
      return true;
    } catch {
      const newDay = this.snap.state.today < this.today(this.snap.state.dayOffset);
      return !newDay || ++this.missed > STEP_TRIES;
    } finally { clearTimeout(timer); }
  }
  /** Opens Apple's permission screen. False if it could not open. */
  connectHealth = async (): Promise<boolean> => {
    try { await this.steps?.connect(); } catch { return false; }
    await this.tick();
    return true;
  };
  seenRankUp = () => this.set({ rankedOvernight: false });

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
    else {
      const { state: now, earned } = this.bringUp(state);
      this.set({ state: now, link, changed: earned, status: 'idle', question: null });
    }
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
