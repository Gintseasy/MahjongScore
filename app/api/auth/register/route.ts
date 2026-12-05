import { ApiError, handle, readJson } from "@/lib/server/api";
import { registerMember } from "@/lib/server/auth";
import { isValidPassword, isValidUsername, USERNAME_RULE } from "@/lib/server/password";

/**
 * 用邀請碼註冊會員帳號：必須先用邀請碼登入，拿到註冊用的 cookie 才能呼叫。
 * 這裡只能建立一般會員；管理員只能用指令腳本建立或升級
 */
export function POST(request: Request) {
  return handle(request, async () => {
    const { username, password } = await readJson(request);
    const name = typeof username === "string" ? username.trim().toLowerCase() : "";
    if (!isValidUsername(name)) throw new ApiError(400, USERNAME_RULE);
    if (typeof password !== "string" || !isValidPassword(password))
      throw new ApiError(400, "密碼至少 8 個字，且不能超過 72 bytes");

    const result = await registerMember(name, password);
    if (result === "expired") throw new ApiError(401, "註冊時間已過或邀請碼已失效，請向管理員索取新的邀請碼");
    if (result === "taken") throw new ApiError(409, "這個帳號已經有人使用，請換一個");
    return { ok: true };
  });
}
