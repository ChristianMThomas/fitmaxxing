import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameProvider } from './src/game/store';
import { Main } from './src/Main';
import { C, fontFiles } from './src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [ready, error] = useFonts(fontFiles);
  const { width, height } = useWindowDimensions();
  const show = ready || !!error;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  if (!show) return null;
  // On a wide browser window, show the app at phone size.
  const framed = Platform.OS === 'web' && width > 500;
  return (
    <SafeAreaProvider style={{ backgroundColor: C.void }}>
      <StatusBar style="light" />
      <View style={framed
        ? { width: 390, height: Math.min(844, height), margin: 'auto', overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.void }
        : { flex: 1, backgroundColor: C.void }}>
        <GameProvider><Main /></GameProvider>
      </View>
    </SafeAreaProvider>
  );
}
