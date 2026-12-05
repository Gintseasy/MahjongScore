import { ApiError, handle, readJson } from "@/lib/server/api";
import { resetPassword } from "@/lib/server/auth";
import { isValidPassword } from "@/lib/server/password";

/** 用重設碼設定新密碼：必須先用重設碼登入，拿到代碼用的 cookie 才能呼叫 */
export function POST(request: Request) {
  return handle(request, async () => {
    const { password } = await readJson(request);
    if (typeof password !== "string" || !isValidPassword(password))
      throw new ApiError(400, "密碼至少 8 個字，且不能超過 72 bytes");
    if ((await resetPassword(password)) === "expired")
      throw new ApiError(401, "時間已過或重設碼已失效，請向管理員索取新的重設碼");
    return { ok: true };
  });
}
