import { ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoginResult, Snapshot } from '../game/account';
import { level, liveStreak, RANKS, State, totalXp } from '../game/engine';
import { useGame } from '../game/store';
import { AppleButton } from '../ui/AppleButton';
import { Button, buzz, Chevron, Glow, Mood, SystemWindow, T, Tag } from '../ui/kit';
import { C } from '../ui/theme';

const PROBLEM: Partial<Record<LoginResult, string>> = {
  offline: "We couldn't reach your account. Check your connection and try again.",
  updateApp: 'Your account was saved by a newer version of Fitmaxxing. Update the app to log in.',
  failed: "Logging in didn't work. Please try again.",
};
const STATUS: Record<Snapshot['status'], string> = {
  idle: 'Everything is saved', saving: 'Saving', offline: 'Waiting for a connection', updateApp: 'Update the app to keep saving',
};

function Centered({ children, mood }: { children: ReactNode; mood?: Mood }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.void }}>
      <Glow />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
        <SystemWindow mood={mood}>{children}</SystemWindow>
      </ScrollView>
    </View>
  );
}

const Problem = ({ children }: { children: string }) => <T tone="small" color={C.redSoft} accessibilityLiveRegion="polite">{children}</T>;

/** The Apple button, with what went wrong under it. */
export function Login({ done }: { done?: () => void }) {
  const { store } = useGame();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LoginResult | null>(null);
  const go = async () => {
    setBusy(true);
    setResult(null);
    const r = await store.logIn();
    setBusy(false);
    setResult(r);
    if (r === 'ok') done?.();
  };
  const problem = result && PROBLEM[result];
  return (
    <View style={{ gap: 10 }}>
      {busy ? <View style={{ height: 52, justifyContent: 'center' }}><ActivityIndicator color={C.spark} accessibilityLabel="Logging in" /></View> : <AppleButton onPress={go} />}
      {problem && <Problem>{problem}</Problem>}
    </View>
  );
}

/** For a guest who wants an account. */
export function LoginScreen({ close }: { close: () => void }) {
  return (
    <Centered>
      <Tag>Log in</Tag>
      <T tone="title" accessibilityRole="header">Keep your progress safe.</T>
      <T tone="soft">Log in to save your progress and pick it up on another phone.</T>
      <T tone="mute">Your player name, height, weight, age and training progress are saved to your account, along with the email Apple shares.</T>
      <Login done={close} />
      <Button kind="text" label="Not now" onPress={close} />
    </Centered>
  );
}

export function LoggedOut() {
  const { store } = useGame();
  return (
    <Centered>
      <Tag>Logged out</Tag>
      <T tone="title" accessibilityRole="header">Your rank is waiting.</T>
      <T tone="soft">Log back in to pick up where you left off.</T>
      <Login />
      <Button kind="text" label="Start as a new player" onPress={store.startNew} />
    </Centered>
  );
}

const Row = ({ a, b, first }: { a: string; b: string; first?: boolean }) => (
  <View accessible style={{ minHeight: 60, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: first ? 0 : 1, borderTopColor: C.line }}>
    <T tone="strong">{a}</T><T tone="mute">{b}</T>
  </View>
);

export function AccountScreen({ close }: { close: () => void }) {
  const { state, user, status, changed } = useGame();
  const insets = useSafeAreaInsets();
  const [leaving, setLeaving] = useState(false);
  if (leaving) return <LogOut close={() => setLeaving(false)} />;
  return (
    <View style={{ flex: 1 }}>
      <Glow color="#09204A" y={0.35} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: insets.top + 8, paddingBottom: 32, gap: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to Profile" onPress={() => { buzz.light(); close(); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron back /></Pressable>
          <T tone="title" accessibilityRole="header">Account</T>
        </View>
        <View style={{ gap: 8 }}>
          <T tone="mute">Logged in as</T>
          <View style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.steel }}>
            <Row first a="Name" b={state.name || 'Player'} />
            <Row a="Email" b={user?.email ?? 'Not shared'} />
            <Row a="Progress" b={status === 'idle' && changed ? STATUS.saving : STATUS[status]} />
          </View>
        </View>
        <Button kind="quiet" label="Log out" onPress={() => setLeaving(true)} />
      </ScrollView>
    </View>
  );
}

function LogOut({ close }: { close: () => void }) {
  const { store } = useGame();
  const [step, setStep] = useState<'ask' | 'busy' | 'unsaved'>('ask');
  const go = async () => { setStep('busy'); if (!(await store.logOut())) setStep('unsaved'); };
  if (step === 'unsaved') {
    return (
      <Centered mood="red">
        <Tag mood="red">Not saved yet</Tag>
        <T tone="title" accessibilityRole="header">Your latest progress isn't saved.</T>
        <T tone="soft">We couldn't reach your account. If you log out now, anything since your last save is gone for good.</T>
        <Button label="Try again" onPress={go} />
        <Button mood="red" kind="quiet" label="Log out and lose it" onPress={() => store.logOut(true)} />
        <Button kind="text" label="Stay logged in" onPress={close} />
      </Centered>
    );
  }
  return (
    <Centered>
      <Tag>Log out</Tag>
      <T tone="title" accessibilityRole="header">Log out of Fitmaxxing?</T>
      <T tone="soft">Your rank, XP and streak stay saved to your account.</T>
      <T tone="soft">Missed days still count while you're logged out. If you need a break, pause your training first.</T>
      <Button label={step === 'busy' ? 'Saving your progress' : 'Log out'} disabled={step === 'busy'} onPress={go} />
      <Button kind="text" label="Stay logged in" disabled={step === 'busy'} onPress={close} />
    </Centered>
  );
}

/** Shown when this phone and the account both have progress. */
export function ChooseSave() {
  const { state, question, store } = useGame();
  const [keep, setKeep] = useState<'phone' | 'account' | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!question) return null;
  const card = (id: 'phone' | 'account', name: string, s: State) => {
    const on = keep === id, streak = liveStreak(s);
    return (
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}. Rank ${RANKS[s.rank]}, level ${level(totalXp(s)).level}, ${streak} day streak`}
        disabled={busy} onPress={() => { buzz.light(); setKeep(id); }}
        style={{ borderWidth: 1, borderColor: on ? C.hot : C.edge, backgroundColor: on ? C.button : C.steel, padding: 14, gap: 2 }}>
        <T tone="strong">{name}</T>
        <T tone="soft" color={on ? '#FFFFFF' : undefined}>Rank {RANKS[s.rank]}, level {level(totalXp(s)).level}</T>
        <T tone="soft" color={on ? '#FFFFFF' : undefined}>{streak} day streak</T>
      </Pressable>
    );
  };
  const save = async () => {
    if (!keep) return;
    setBusy(true);
    const ok = await store.choose(keep);
    setBusy(false);
    setFailed(!ok);
  };
  return (
    <Centered>
      <Tag>Two saves</Tag>
      <T tone="title" accessibilityRole="header">Which progress do you want to keep?</T>
      <T tone="soft">This phone and your account are different. The one you don't pick is erased.</T>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {card('phone', 'On this phone', state)}
        {card('account', 'In your account', question.state)}
      </View>
      {failed && <Problem>That didn't save. Check your connection and your choice, then try again.</Problem>}
      <Button label={busy ? 'Saving' : 'Keep this progress'} disabled={!keep || busy} onPress={save} />
      <Button kind="text" label="Decide later and stay logged out" disabled={busy} onPress={store.decideLater} />
    </Centered>
  );
}
