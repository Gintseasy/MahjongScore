import { ScoreBoard } from "@/components/ScoreBoard";
import { mockSessions } from "@/lib/mock-data";
import { parseDateKey } from "@/lib/date";

export default function Home() {
  // 預設顯示最近一筆紀錄所在的月份
  const latest = mockSessions.reduce((a, b) => (a.date > b.date ? a : b)).date;
  const { year, month } = parseDateKey(latest);

  return (
    <main className="flex-1">
      <ScoreBoard sessions={mockSessions} initialMonth={{ year, month }} />
    </main>
  );
}
