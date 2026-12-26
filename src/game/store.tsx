import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { addDays, catchUp, dateKey, migrate, newGame, State } from './engine';

const KEY = 'fitmaxxing.v1';
const now = (offset = 0) => addDays(dateKey(new Date()), offset);

type Store = { state: State; update: (f: (s: State) => State) => void; reset: () => void };
const Ctx = createContext<Store | null>(null);

async function load(): Promise<State> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    const state = migrate(saved);
    if (state) return catchUp(state, now(state.dayOffset));
  } catch {
    // Storage can be blocked in a browser preview. Start fresh instead of failing.
  }
  return newGame(now());
}

/** Keeps the whole game on this device. Nothing is sent anywhere. */
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => { load().then(setState); }, []);
  useEffect(() => {
    if (!state) return;
    const raw = JSON.stringify(state);
    writes.current = writes.current.then(() => AsyncStorage.setItem(KEY, raw)).catch(() => {});
  }, [state]);
  useEffect(() => {
    // Opens the new day at midnight, or when the app comes back to the front.
    const tick = () => setState((s) => (s ? catchUp(s, now(s.dayOffset)) : s));
    const timer = setInterval(tick, 20000);
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') tick(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  const update = useCallback((f: (s: State) => State) => setState((s) => (s ? f(s) : s)), []);
  const reset = useCallback(() => setState(newGame(now())), []);
  if (!state) return null;
  return <Ctx.Provider value={{ state, update, reset }}>{children}</Ctx.Provider>;
}

export function useGame(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error('useGame needs a GameProvider');
  return store;
}
