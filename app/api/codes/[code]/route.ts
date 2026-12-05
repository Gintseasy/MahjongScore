import { ApiError, handle, requireAdmin } from "@/lib/server/api";
import { revokeCode } from "@/lib/server/codes";

type Context = { params: Promise<{ code: string }> };

/** 作廢一組代碼 */
export function DELETE(request: Request, { params }: Context) {
  return handle(request, async () => {
    await requireAdmin();
    const { code } = await params;
    if (!/^\d{4}$/.test(code)) throw new ApiError(400, "代碼格式錯誤");
    await revokeCode(code);
    return { ok: true };
  });
}
