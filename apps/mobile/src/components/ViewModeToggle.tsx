import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import Icon, { type IconName } from './Icon';

export type TodoViewMode = 'list' | 'calendar';

const OPTIONS: { value: TodoViewMode; label: string; icon: IconName }[] = [
  { value: 'list', label: '목록으로 보기', icon: 'list' },
  { value: 'calendar', label: '달력으로 보기', icon: 'calendar' },
];

interface Props {
  value: TodoViewMode;
  onChange: (mode: TodoViewMode) => void;
}

/** 목록 / 달력 보기 전환 (웹 ViewModeToggle과 같은 모양) */
export default function ViewModeToggle({ value, onChange }: Props) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="보기 방식" style={styles.group}>
      {OPTIONS.map(option => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            hitSlop={4}
            style={[styles.button, active && styles.buttonActive]}
          >
            <Icon
              name={option.icon}
              size={16}
              color={active ? colors.foreground : colors.muted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  button: {
    width: 32,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});
