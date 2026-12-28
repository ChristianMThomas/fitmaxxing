import { useState } from 'react';
import { View } from 'react-native';
import { STEP_GOAL } from '../game/engine';
import { useGame } from '../game/store';
import { Button, T } from './kit';

/** Today's count from Apple Health, or null when steps are ticked by hand. */
export function useSteps(): { text: string; reached: boolean } | null {
  const { stepsToday: n } = useGame();
  if (n === null) return null;
  // Apple never says if the player refused access. It only looks like no steps.
  if (n === 0) return { reached: false, text: 'No steps yet today. If that looks wrong, check access in the Health app, or tick this by hand.' };
  return { reached: n >= STEP_GOAL, text: `${n.toLocaleString('en-US')} of ${STEP_GOAL.toLocaleString('en-US')} steps` };
}

/** Shows until the player has answered Apple's permission screen. */
export function ConnectHealth() {
  const { health, store } = useGame();
  const [failed, setFailed] = useState(false);
  if (health !== 'ask') return null;
  return (
    <View style={{ gap: 8, paddingBottom: 14 }}>
      <Button kind="quiet" label="Connect Apple Health" onPress={async () => setFailed(!(await store.connectHealth()))} />
      <T tone="small">
        {failed ? 'Apple Health could not be opened. Try again, or tick your steps by hand.'
          : 'Counts steps from your iPhone and Apple Watch, and ticks the steps mission for you. Your step count stays on this iPhone. If you log in, only the finished mission is saved to your account.'}
      </T>
    </View>
  );
}
