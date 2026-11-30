import { MdChevronRight } from 'react-icons/md';

interface Props {
  count: number;
  onClick: () => void;
}

/** '오늘' 목록 아래: 이번 주 안에 해야 할 할일이 더 있다는 걸 미리 알려줘요 */
export default function UpcomingWeekHint({ count, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`이번 주 안에 할 일 ${count}개 보기`}
      className="mt-3 inline-flex items-center gap-1 rounded-full bg-background px-3 py-2 text-[13px] font-semibold text-muted transition-colors hover:text-foreground active:scale-[0.98]"
    >
      이번 주 안에
      <span className="text-foreground tabular-nums">{count}</span>개
      <MdChevronRight className="h-4 w-4" aria-hidden />
    </button>
  );
}
