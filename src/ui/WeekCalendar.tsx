import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { physiqueOf } from '../data/physiques/index.ts';
import { addDays, dayStarted, setWorkoutDays, weekday, weekOf, workoutDaysOf } from '../game/engine';
import { useGame } from '../game/store';
import { Button, buzz, T } from './kit';
import { C } from './theme';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LABELS = { gym: 'Train', jog: 'Jog', rest: 'Rest' };

/** The next seven days, from today. It opens for picking when no days are picked yet. */
export function WeekCalendar() {
  const { state, update } = useGame();
  const plan = physiqueOf(state.physique), need = plan.splits.length;
  const [editing, setEditing] = useState(!state.workoutDays);
  const [picked, setPicked] = useState(() => workoutDaysOf(state));
  const week = weekOf(state), now = weekday(state.today), missing = need - picked.length;
  const toggle = (d: number) => { buzz.light(); setPicked(picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d]); };
  const edit = (on: boolean) => { setPicked(workoutDaysOf(state)); setEditing(on); };
  return (
    <View style={{ marginHorizontal: 16, padding: 10, gap: 10, borderWidth: 1, borderColor: editing ? C.spark : C.edge, backgroundColor: C.steel }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44, paddingLeft: 4 }}>
        <T tone="strong" accessibilityRole="header" style={{ flexShrink: 1 }}>{editing ? `Pick your ${need} workout days` : 'Next 7 days'}</T>
        {!editing && <Button kind="text" label="Change days" onPress={() => edit(true)} />}
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {WEEKDAYS.map((_, ahead) => {
          const d = (now + ahead) % 7, name = WEEKDAYS[d];
          // Today keeps the plan it opened with, even if the days were changed later.
          const kind = editing ? (picked.includes(d) ? 'gym' : 'rest') : d === now ? state.day.kind : week[d];
          const gym = kind === 'gym', full = editing && !gym && missing <= 0, date = Number(addDays(state.today, ahead).slice(8));
          return (
            <Pressable key={name} disabled={!editing || full} onPress={() => toggle(d)}
              accessible accessibilityRole={editing ? 'checkbox' : 'text'} accessibilityState={editing ? { checked: gym, disabled: full } : undefined}
              accessibilityLabel={`${name} ${date}${d === now ? ', today' : ''}${editing ? '' : `, ${LABELS[kind]}`}`}
              style={({ pressed }) => ({
                flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', borderWidth: d === now ? 2 : 1,
                borderColor: d === now ? C.hot : gym ? C.rail : C.line, backgroundColor: gym ? C.button : 'transparent',
                opacity: pressed || full ? 0.55 : 1,
              })}>
              <T maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 16, color: gym ? '#FFFFFF' : C.mute }}>{name.slice(0, 3)}</T>
              <T tone="strong" maxFontSizeMultiplier={1.1}>{date}</T>
              <T maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 16, color: gym ? '#FFFFFF' : kind === 'jog' ? C.spark : C.mute }}>{LABELS[kind]}</T>
            </Pressable>
          );
        })}
      </View>
      {editing && (
        <View style={{ gap: 6 }}>
          <T tone="small" style={{ paddingHorizontal: 4 }}>
            {missing > 0 ? `Pick ${missing} more.` : 'These repeat every week. To swap, tap a picked day first.'}
            {dayStarted(state.day) ? ' You already started today, so changes begin tomorrow.' : ''}
          </T>
          <Button label="Save days" disabled={missing !== 0} onPress={() => { update((s) => setWorkoutDays(s, picked)); setEditing(false); }} />
          {state.workoutDays && <Button kind="text" label="Cancel" onPress={() => edit(false)} />}
        </View>
      )}
    </View>
  );
}
