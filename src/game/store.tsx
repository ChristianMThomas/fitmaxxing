import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { auth } from '../lib/auth';
import { steps } from '../lib/steps';
import { GameStore, Snapshot } from './account';
import { addDays, dateKey } from './engine';

const TICK_MS = 20000, SAVE_AFTER_MS = 2000;
const today = (offset = 0) => addDays(dateKey(new Date()), offset);

const Ctx = createContext<GameStore | null>(null);

/** Keeps the whole game on this device. It only goes online once the player logs in. */
export function GameProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<GameStore | null>(null);
  useEffect(() => { GameStore.open(AsyncStorage, auth, today, steps).then(setStore); }, []);
  if (!store) return null;
  return <Ctx.Provider value={store}><Upkeep store={store} />{children}</Ctx.Provider>;
}

function Upkeep({ store }: { store: GameStore }) {
  const { state, user, changed } = useSyncExternalStore(store.subscribe, store.get);
  useEffect(() => {
    store.syncNow();
    // Opens the new day at midnight, or when the app comes back to the front, and retries saves that failed.
    const timer = setInterval(async () => {
      await store.tick();
      const s = store.get();
      if (s.changed || s.status === 'offline') store.syncNow();
    }, TICK_MS);
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') store.tick().then(store.syncNow); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [store]);
  useEffect(() => {
    if (!user || !changed) return;
    const timer = setTimeout(store.syncNow, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [store, state, user, changed]);
  return null;
}

type Game = Snapshot & Pick<GameStore, 'update' | 'reset'> & { store: GameStore };
export function useGame(): Game {
  const store = useContext(Ctx);
  if (!store) throw new Error('useGame needs a GameProvider');
  const snap = useSyncExternalStore(store.subscribe, store.get);
  return { ...snap, store, update: store.update, reset: store.reset };
}
