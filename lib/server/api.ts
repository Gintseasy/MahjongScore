import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { User } from "@/lib/types";
import { ValidationError } from "@/lib/validation";
import { getCurrentUser } from "./auth";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** 統一的 API 外層：擋跨站寫入、把錯誤轉成不含內部細節的回應。run 回傳 Response 時（例如檔案下載）直接送出 */
export async function handle(request: Request, run: () => Promise<unknown>) {
  try {
    if (request.method !== "GET") assertSameOrigin(request);
    const result = await run();
    if (result instanceof Response) return result;
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Next.js 內部用來控制流程的錯誤（例如建置時 cookies() 中止預先產生）要交還給 Next.js，不能當成伺服器錯誤
    unstable_rethrow(error);
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ValidationError) return Response.json({ error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ error: "伺服器發生錯誤，請稍後再試" }, { status: 500 });
  }
}

function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== request.headers.get("host")) throw new ApiError(403, "不允許的請求來源");
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "請先登入");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") throw new ApiError(403, "沒有權限執行這個操作");
  return user;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "資料格式錯誤");
  return body as Record<string, unknown>;
}
