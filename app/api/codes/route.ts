import { handle, requireAdmin } from "@/lib/server/api";
import { createInvite, listCodes } from "@/lib/server/codes";

/** 目前有效的一次性代碼，只有管理員可以查看 */
export function GET(request: Request) {
  return handle(request, async () => {
    await requireAdmin();
    return { codes: await listCodes() };
  });
}

/** 產生一組邀請碼 */
export function POST(request: Request) {
  return handle(request, async () => {
    const admin = await requireAdmin();
    return await createInvite(admin.username);
  });
}
