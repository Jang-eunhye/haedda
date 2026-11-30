import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { HistoryEntry, Todo, TodoCategory } from '@haedda/types';
import {
  buildMonthGrid,
  formatCalendarDayTitle,
  groupCompletionsByDay,
  groupTodosByDeadline,
  shiftMonth,
} from '@haedda/domain';
import { getTodayISO, parseDateParts } from '@haedda/utils';
import { CATEGORY_COLOR, colors } from '@/src/theme/colors';
import Icon from './Icon';
import ViewModeToggle, { type TodoViewMode } from './ViewModeToggle';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const NO_CATEGORY_COLOR = '#a1a1aa';

interface Props {
  todos: Todo[];
  history: HistoryEntry[];
  categories: TodoCategory[];
  viewMode: TodoViewMode;
  onViewModeChange: (mode: TodoViewMode) => void;
  onComplete: (id: string) => void;
  onOpen: (todo: Todo) => void;
  bottomInset: number;
}

function colorOf(categories: TodoCategory[], categoryId?: string): string {
  const color = categories.find(c => c.id === categoryId)?.color;
  return color ? CATEGORY_COLOR[color] : NO_CATEGORY_COLOR;
}

function TodoRow({
  todo,
  color,
  onComplete,
  onOpen,
}: {
  todo: Todo;
  color: string;
  onComplete: (id: string) => void;
  onOpen: (todo: Todo) => void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onComplete(todo.id)}
        accessibilityRole="button"
        accessibilityLabel={`${todo.content} 완료하기`}
        hitSlop={8}
        style={({ pressed }) => [styles.checkRing, { borderColor: color }, pressed && styles.pressed]}
      />
      <Pressable
        onPress={() => onOpen(todo)}
        accessibilityRole="button"
        accessibilityLabel={`${todo.content} 자세히 보기`}
        style={styles.rowMain}
      >
        <Text style={styles.rowTitle} numberOfLines={1}>
          {todo.content}
        </Text>
        {todo.recurrence && <Icon name="repeat" size={14} color={colors.muted} />}
      </Pressable>
      {todo.stickerCount > 0 && (
        <Text style={styles.stars} accessibilityLabel={`스티커 ${todo.stickerCount}개`}>
          {todo.stickerCount <= 3 ? '⭐'.repeat(todo.stickerCount) : `⭐ ${todo.stickerCount}`}
        </Text>
      )}
    </View>
  );
}

function CompletedRow({ entry }: { entry: HistoryEntry }) {
  return (
    <View style={styles.row}>
      <View style={styles.checkDone} accessibilityLabel="완료함">
        <Icon name="check" size={14} color={colors.white} />
      </View>
      <Text style={[styles.rowTitle, styles.rowTitleDone]} numberOfLines={1}>
        {entry.content}
      </Text>
      {entry.stickers > 0 && <Text style={styles.earned}>+{entry.stickers} ⭐</Text>}
    </View>
  );
}

/** 할일 탭의 달력 보기 (웹 TodoCalendarView와 같은 동작) */
export default function TodoCalendarView({
  todos,
  history,
  categories,
  viewMode,
  onViewModeChange,
  onComplete,
  onOpen,
  bottomInset,
}: Props) {
  const today = getTodayISO();
  const initial = parseDateParts(today);
  const [month, setMonth] = useState({ year: initial.year, month: initial.month });
  const [selected, setSelected] = useState(today);
  const [showNoDeadline, setShowNoDeadline] = useState(false);

  const grid = useMemo(() => buildMonthGrid(month.year, month.month), [month]);
  const todosByDay = useMemo(() => groupTodosByDeadline(todos), [todos]);
  const completionsByDay = useMemo(() => groupCompletionsByDay(history), [history]);
  const noDeadlineTodos = useMemo(() => todos.filter(t => !t.deadline), [todos]);

  const selectedTodos = todosByDay.get(selected) ?? [];
  const selectedDone = completionsByDay.get(selected) ?? [];
  const selectedEarned = selectedDone.reduce((sum, e) => sum + Math.max(0, e.stickers), 0);
  const isEmptyDay = selectedTodos.length === 0 && selectedDone.length === 0;

  const moveMonth = (delta: number) => {
    const next = shiftMonth(month.year, month.month, delta);
    setMonth(next);
    const isCurrent = next.year === initial.year && next.month === initial.month;
    setSelected(isCurrent ? today : `${next.year}-${String(next.month).padStart(2, '0')}-01`);
  };

  // 7칸씩 줄로 나눠 그린다 (마지막 줄은 빈 칸으로 채움)
  const weeks = useMemo(() => {
    const cells = [...grid];
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [grid]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{ paddingBottom: 96 + bottomInset }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.monthHead}>
        <View style={styles.monthTitleRow}>
          <Text style={styles.monthTitle} accessibilityRole="header">
            {month.year !== initial.year ? `${month.year}년 ` : ''}
            {month.month}월
          </Text>
          <Pressable
            onPress={() => moveMonth(-1)}
            accessibilityRole="button"
            accessibilityLabel="이전 달"
            hitSlop={6}
            style={styles.monthNav}
          >
            <Icon name="chevronLeft" size={18} color={colors.muted} />
          </Pressable>
          <Pressable
            onPress={() => moveMonth(1)}
            accessibilityRole="button"
            accessibilityLabel="다음 달"
            hitSlop={6}
            style={styles.monthNav}
          >
            <Icon name="chevronRight" size={18} color={colors.muted} />
          </Pressable>
        </View>
        <ViewModeToggle value={viewMode} onChange={onViewModeChange} />
      </View>

      <View style={styles.weekRow} importantForAccessibility="no-hide-descendants">
        {WEEKDAYS.map((label, i) => (
          <Text key={label} style={[styles.weekday, i === 0 && styles.sunday]}>
            {label}
          </Text>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={`w${wi}`} style={styles.weekRow}>
          {week.map((cell, ci) => {
            if (!cell) return <View key={`b${wi}-${ci}`} style={styles.cell} />;
            const dayTodos = todosByDay.get(cell.day) ?? [];
            const done = (completionsByDay.get(cell.day)?.length ?? 0) > 0;
            const isSelected = cell.day === selected;
            const isToday = cell.day === today;
            const isPast = cell.day < today;
            return (
              <Pressable
                key={cell.day}
                onPress={() => setSelected(cell.day)}
                accessibilityRole="button"
                accessibilityLabel={`${month.month}월 ${cell.date}일${done ? ', 완료한 날' : ''}${
                  dayTodos.length > 0 ? `, 할일 ${dayTodos.length}개` : ''
                }`}
                accessibilityState={{ selected: isSelected }}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.dayCircle,
                    done && styles.dayDone,
                    isToday && !isSelected && styles.dayToday,
                    isSelected && styles.daySelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isPast && !done && styles.dayPast,
                      isToday && styles.dayTextToday,
                      isSelected && styles.dayTextSelected,
                    ]}
                  >
                    {cell.date}
                  </Text>
                </View>
                <View style={styles.dots}>
                  {dayTodos.slice(0, 3).map(todo => (
                    <View
                      key={todo.id}
                      style={[styles.dot, { backgroundColor: colorOf(categories, todo.categoryId) }]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.dayHead}>
        <Text style={styles.dayTitle} accessibilityRole="header">
          {selected === today ? '오늘 · ' : ''}
          {formatCalendarDayTitle(selected)}
        </Text>
        {selectedEarned > 0 && <Text style={styles.earned}>+{selectedEarned} ⭐</Text>}
      </View>

      {isEmptyDay ? (
        <Text style={styles.emptyDay}>
          {selected < today ? '이날은 완료한 할일이 없어요' : '이날 마감인 할일이 없어요'}
        </Text>
      ) : (
        <View>
          {selectedDone.map(entry => (
            <CompletedRow key={entry.id} entry={entry} />
          ))}
          {selectedTodos.map(todo => (
            <TodoRow
              key={todo.id}
              todo={todo}
              color={colorOf(categories, todo.categoryId)}
              onComplete={onComplete}
              onOpen={onOpen}
            />
          ))}
        </View>
      )}

      {noDeadlineTodos.length > 0 && (
        <View style={styles.noDeadline}>
          <Pressable
            onPress={() => setShowNoDeadline(v => !v)}
            accessibilityRole="button"
            accessibilityLabel={`기한 없는 할일 ${noDeadlineTodos.length}개`}
            accessibilityState={{ expanded: showNoDeadline }}
            style={styles.noDeadlineChip}
          >
            <Text style={styles.noDeadlineLabel}>
              기한 없음 <Text style={styles.noDeadlineCount}>{noDeadlineTodos.length}</Text>
            </Text>
            <Icon
              name={showNoDeadline ? 'chevronDown' : 'chevronRight'}
              size={14}
              color={colors.muted}
            />
          </Pressable>
          {showNoDeadline &&
            noDeadlineTodos.map(todo => (
              <TodoRow
                key={todo.id}
                todo={todo}
                color={colorOf(categories, todo.categoryId)}
                onComplete={onComplete}
                onOpen={onOpen}
              />
            ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  monthHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 12,
  },
  monthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  monthTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.foreground,
  },
  monthNav: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
    color: colors.muted,
    marginBottom: 2,
  },
  sunday: {
    color: 'rgba(239, 68, 68, 0.75)',
  },
  cell: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    gap: 3,
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDone: {
    backgroundColor: colors.accentMuted,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: 'rgba(24, 24, 27, 0.3)',
  },
  daySelected: {
    backgroundColor: colors.foreground,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
  dayPast: {
    color: '#a1a1aa',
  },
  dayTextToday: {
    fontWeight: '700',
  },
  dayTextSelected: {
    color: colors.white,
  },
  dots: {
    height: 4,
    flexDirection: 'row',
    gap: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dayHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 4,
    paddingHorizontal: 4,
  },
  dayTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.foreground,
  },
  emptyDay: {
    paddingHorizontal: 4,
    paddingVertical: 16,
    fontSize: 14,
    color: colors.muted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
    color: colors.foreground,
  },
  rowTitleDone: {
    flex: 1,
    color: colors.muted,
  },
  checkRing: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  checkDone: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  stars: {
    fontSize: 13,
    letterSpacing: 1,
  },
  earned: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  noDeadline: {
    paddingTop: 12,
  },
  noDeadlineChip: {
    alignSelf: 'flex-start',
    marginHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9999,
    backgroundColor: colors.background,
  },
  noDeadlineLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  noDeadlineCount: {
    color: colors.foreground,
    fontVariant: ['tabular-nums'],
  },
});
