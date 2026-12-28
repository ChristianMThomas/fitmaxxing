import { TurboModuleRegistry } from 'react-native';
import type { Steps } from '../game/account';
import { dateKey } from '../game/engine';

const STEP_COUNT = 'HKQuantityTypeIdentifierStepCount';
/** `AuthorizationRequestStatus.unnecessary`: Apple's permission screen has already been answered. */
const ANSWERED = 2;

// Expo Go doesn't have the Apple Health code, and loading the library there would crash the app.
const health = TurboModuleRegistry.get('NitroModules')
  ? (require('@kingstinct/react-native-healthkit') as typeof import('@kingstinct/react-native-healthkit'))
  : null;

/** Reads steps from Apple Health, where the iPhone and Apple Watch both save them. It never writes anything. */
export const steps: Steps | null = health && {
  status: async () => {
    if (!health.isHealthDataAvailable()) return 'none';
    return (await health.getRequestStatusForAuthorization({ toRead: [STEP_COUNT] })) === ANSWERED ? 'on' : 'ask';
  },
  connect: async () => { await health.requestAuthorization({ toRead: [STEP_COUNT] }); },
  read: async (from) => {
    const [y, m, d] = from.split('-').map(Number), start = new Date(y, m - 1, d);
    // Apple's own totals count steps once when the iPhone and the watch both saw them.
    const days = await health.queryStatisticsCollectionForQuantity(
      STEP_COUNT, ['cumulativeSum'], start, { day: 1 }, { unit: 'count', filter: { date: { startDate: start } } },
    );
    return Object.fromEntries(days.flatMap((x) => (x.startDate ? [[dateKey(x.startDate), Math.round(x.sumQuantity?.quantity ?? 0)]] : [])));
  },
};
