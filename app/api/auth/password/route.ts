import { ApiError, handle, readJson, requireUser } from "@/lib/server/api";
import { changePassword } from "@/lib/server/auth";
import { isValidPassword } from "@/lib/server/password";

/** 修改自己的密碼；其他裝置的登入會失效，這台裝置保持登入 */
export function POST(request: Request) {
  return handle(request, async () => {
    const user = await requireUser();
    const { currentPassword, newPassword } = await readJson(request);
    if (typeof currentPassword !== "string" || !currentPassword) throw new ApiError(400, "請輸入目前的密碼");
    if (typeof newPassword !== "string" || !isValidPassword(newPassword))
      throw new ApiError(400, "新密碼至少 8 個字，且不能超過 72 bytes");

    const result = await changePassword(user.username, currentPassword, newPassword);
    if (result === "locked") throw new ApiError(429, "密碼錯誤次數過多，請 15 分鐘後再試");
    if (result === "invalid") throw new ApiError(400, "目前的密碼不正確");
    return { ok: true };
  });
}
