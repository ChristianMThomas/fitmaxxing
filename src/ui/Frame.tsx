import { createContext, ReactNode, useContext, useLayoutEffect, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { C } from './theme';

/** A browser window with room for the desktop dashboard. */
export function useWide() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 1024;
}

const FullWindow = createContext<(full: boolean) => void>(() => {});

/** Lets a screen leave the phone frame for as long as it is shown. */
export function useFullWindow() {
  const set = useContext(FullWindow);
  useLayoutEffect(() => { set(true); return () => set(false); }, [set]);
}

/** On a wide browser window, shows the app at phone size. It is always the same View, so resizing keeps the game mounted. */
export function Frame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const [full, setFull] = useState(false);
  const framed = Platform.OS === 'web' && width > 500 && !full;
  return (
    <View style={framed
      ? { width: 390, height: Math.min(844, height), margin: 'auto', overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.void }
      : { flex: 1, backgroundColor: C.void }}>
      <FullWindow.Provider value={setFull}>{children}</FullWindow.Provider>
    </View>
  );
}
