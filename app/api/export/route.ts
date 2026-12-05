import { toBackupCsv } from "@/lib/backup-csv";
import { handle, requireAdmin } from "@/lib/server/api";
import { listGames } from "@/lib/server/games";

/** 匯出全部對局為 CSV 備份（不含帳號資料），只有管理員可以使用 */
export function GET(request: Request) {
  return handle(request, async () => {
    await requireAdmin();
    return new Response(toBackupCsv(await listGames()), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="mahjong-backup.csv"',
        "Cache-Control": "no-store",
      },
    });
  });
}
