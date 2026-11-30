/**
 * '이번 달'은 뺐어요. 막연하게 긴 기한은 말일까지 미루게 만들어서,
 * 한 달 뒤 날짜가 필요하면 '직접 선택'으로 고르게 해요.
 */
export type DeadlinePreset = 'today' | 'tomorrow' | 'week' | 'later';

export const DEADLINE_PRESET_OPTIONS = [
  { value: 'today' as const, label: '오늘' },
  { value: 'tomorrow' as const, label: '내일' },
  { value: 'week' as const, label: '이번 주' },
  { value: 'later' as const, label: '나중에' },
];
