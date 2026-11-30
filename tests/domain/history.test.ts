import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { HistoryEntry } from '@haedda/types';
import {
  createHistoryEntry,
  formatHistoryDayLabel,
  formatHistoryTime,
  groupHistoryByDay,
  parseHistoryFromUnknown,
  prependHistory,
  selectRecentHistoryGroups,
  summarizeHistory,
} from '@haedda/domain';
import { NOW, freezeTime, unfreezeTime } from '../helpers.ts';

/** 로컬 시각으로 기록 하나 만들기 (m은 1~12) */
function entry(id: string, m: number, d: number, h: number, type: 'todo' | 'reward' = 'todo', stickers = 1): HistoryEntry {
  return createHistoryEntry({ type, content: id, stickers }, new Date(2026, m - 1, d, h, 0), id);
}

describe('기록 만들기·쌓기', () => {
  it('카테고리가 있을 때만 categoryId를 넣는다', () => {
    const a = createHistoryEntry({ type: 'todo', content: '빨래', stickers: 2 }, NOW, 'a');
    const b = createHistoryEntry({ type: 'todo', content: '영어', stickers: 1, categoryId: 'c1' }, NOW, 'b');
    assert.equal('categoryId' in a, false);
    assert.equal(b.categoryId, 'c1');
    assert.equal(a.at, NOW.toISOString());
  });

  it('새 기록은 맨 앞에 들어가고 최대 개수를 넘으면 오래된 것부터 버린다', () => {
    const history = [entry('b', 11, 13, 9), entry('a', 11, 12, 9)];
    const next = prependHistory(history, entry('c', 11, 14, 9), 2);
    assert.deepEqual(next.map(e => e.id), ['c', 'b']);
  });
});

describe('기록 불러오기', () => {
  it('형식이 맞지 않는 값은 버린다', () => {
    const good = entry('a', 11, 14, 9);
    const parsed = parseHistoryFromUnknown([good, { id: 'x' }, null, 'text']);
    assert.deepEqual(parsed.map(e => e.id), ['a']);
  });

  it('배열이 아니면 빈 목록이다', () => {
    assert.deepEqual(parseHistoryFromUnknown({ id: 'a' }), []);
    assert.deepEqual(parseHistoryFromUnknown(undefined), []);
  });
});

describe('기록 요약·묶기', () => {
  before(() => freezeTime());
  after(() => unfreezeTime());

  const history = [
    entry('r1', 11, 14, 9, 'reward', -10),
    entry('t3', 11, 14, 8, 'todo', 3),
    entry('t2', 11, 13, 20, 'todo', 0),
    entry('t1', 11, 8, 9, 'todo', 2),
  ];

  it('기간 안의 완료 수, 받은 스티커, 쓴 스티커를 센다', () => {
    assert.deepEqual(summarizeHistory(history, '2026-11-09', '2026-11-15'), { completed: 2, earned: 3, spent: 10 });
  });

  it('날짜별로 묶고 최신 날짜가 먼저 온다', () => {
    const groups = groupHistoryByDay(history);
    assert.deepEqual(groups.map(g => g.day), ['2026-11-14', '2026-11-13', '2026-11-08']);
    assert.deepEqual(groups[0].entries.map(e => e.id), ['r1', 't3']);
  });

  it('날짜 제목은 오늘 / 어제 / M월 D일 / 다른 해는 연도까지', () => {
    assert.equal(formatHistoryDayLabel('2026-11-14', NOW), '오늘');
    assert.equal(formatHistoryDayLabel('2026-11-13', NOW), '어제');
    assert.equal(formatHistoryDayLabel('2026-11-02', NOW), '11월 2일');
    assert.equal(formatHistoryDayLabel('2025-12-31', NOW), '2025년 12월 31일');
  });

  it('시각은 오전/오후 12시간제', () => {
    assert.equal(formatHistoryTime(entry('a', 11, 14, 0)), '오전 12:00');
    assert.equal(formatHistoryTime(entry('b', 11, 14, 15)), '오후 3:00');
  });
});

describe('기록 2주씩 보기', () => {
  before(() => freezeTime());
  after(() => unfreezeTime());

  const groups = groupHistoryByDay([
    entry('d14', 11, 14, 9),
    entry('d01', 11, 1, 9),
    entry('d31', 10, 31, 9),
    entry('d20', 10, 20, 9),
  ]);

  it('최근 14일(오늘 포함) 안의 날짜만 보여주고 나머지 수를 알려준다', () => {
    // 11/14 기준 14일 = 11/1 ~ 11/14
    const { visible, hiddenDayCount } = selectRecentHistoryGroups(groups, 14, NOW);
    assert.deepEqual(visible.map(g => g.day), ['2026-11-14', '2026-11-01']);
    assert.equal(hiddenDayCount, 2);
  });

  it('더 보기로 기간을 늘리면 이전 기록이 더 나온다', () => {
    const { visible, hiddenDayCount } = selectRecentHistoryGroups(groups, 28, NOW);
    assert.deepEqual(visible.map(g => g.day), ['2026-11-14', '2026-11-01', '2026-10-31', '2026-10-20']);
    assert.equal(hiddenDayCount, 0);
  });

  it('기간 안에 기록이 없어도 가장 최근 하루는 보여준다', () => {
    const old = groupHistoryByDay([entry('a', 9, 1, 9), entry('b', 8, 1, 9)]);
    const { visible, hiddenDayCount } = selectRecentHistoryGroups(old, 14, NOW);
    assert.deepEqual(visible.map(g => g.day), ['2026-09-01']);
    assert.equal(hiddenDayCount, 1);
  });

  it('기록이 없으면 빈 목록', () => {
    assert.deepEqual(selectRecentHistoryGroups([], 14, NOW), { visible: [], hiddenDayCount: 0 });
  });
});
