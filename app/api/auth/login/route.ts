import { ApiError, handle, readJson } from "@/lib/server/api";
import { login } from "@/lib/server/auth";

export function POST(request: Request) {
  return handle(request, async () => {
    const { username, password } = await readJson(request);
    if (typeof username !== "string" || typeof password !== "string" || !username || !password)
      throw new ApiError(400, "請輸入帳號和密碼");
    if (username.length > 50 || password.length > 200) throw new ApiError(401, "帳號或密碼錯誤");

    const result = await login(username, password);
    if (result === "locked") throw new ApiError(429, "登入失敗次數過多，請 15 分鐘後再試");
    if (result === "codeLocked") throw new ApiError(429, "邀請碼登入失敗次數過多，暫停使用 10 分鐘，請稍後再試");
    if (result === "invalid") throw new ApiError(401, "帳號或密碼錯誤");
    return { ok: true };
  });
}
