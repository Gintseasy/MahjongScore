import { handle, requireAdmin } from "@/lib/server/api";
import { createResetCode } from "@/lib/server/codes";

type Context = { params: Promise<{ username: string }> };

/** 替一般會員產生重設碼；管理員帳號會被拒絕（只能用 npm run reset-code） */
export function POST(request: Request, { params }: Context) {
  return handle(request, async () => {
    const admin = await requireAdmin();
    const { username } = await params;
    return await createResetCode(username, admin.username);
  });
}
