import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameProvider } from './src/game/store';
import { Main } from './src/Main';
import { C, fontFiles } from './src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [ready, error] = useFonts(fontFiles);
  const show = ready || !!error;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  if (!show) return null;
  return (
    <SafeAreaProvider style={{ backgroundColor: C.void }}>
      <StatusBar style="light" />
      <GameProvider><Main /></GameProvider>
    </SafeAreaProvider>
  );
}
