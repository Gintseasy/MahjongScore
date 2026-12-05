import { handle, requireAdmin } from "@/lib/server/api";
import { listAccounts } from "@/lib/server/codes";

/** 帳號清單（不含密碼），只有管理員可以查看 */
export function GET(request: Request) {
  return handle(request, async () => {
    await requireAdmin();
    return { accounts: await listAccounts() };
  });
}
