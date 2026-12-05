import { handle, requireAdmin } from "@/lib/server/api";
import { deleteAccount } from "@/lib/server/codes";

type Context = { params: Promise<{ username: string }> };

/** 刪除一般會員帳號；管理員帳號會被拒絕 */
export function DELETE(request: Request, { params }: Context) {
  return handle(request, async () => {
    await requireAdmin();
    const { username } = await params;
    await deleteAccount(username);
    return { ok: true };
  });
}
