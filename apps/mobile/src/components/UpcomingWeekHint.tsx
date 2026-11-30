import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '@/src/theme/colors';
import Icon from './Icon';

interface Props {
  count: number;
  onPress: () => void;
  center?: boolean;
}

/** '오늘' 목록 아래: 이번 주 안에 해야 할 할일이 더 있다는 걸 미리 알려줘요 */
export default function UpcomingWeekHint({ count, onPress, center }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`이번 주 안에 할 일 ${count}개 보기`}
      hitSlop={6}
      style={({ pressed }) => [
        styles.pill,
        center && styles.center,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.label}>
        이번 주 안에 <Text style={styles.count}>{count}</Text>개
      </Text>
      <Icon name="chevronRight" size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 9999,
    backgroundColor: colors.background,
  },
  center: {
    alignSelf: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.muted,
  },
  count: {
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
});
