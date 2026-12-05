/** 前端唯一的資料出入口：一律呼叫同網域的後端 API，權限與資料檢查都在後端 */
export async function callApi<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  }).catch(() => {
    throw new Error("無法連線到伺服器");
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // 登入已失效：重新載入後會回到登入畫面
    if (res.status === 401 && path !== "/api/auth/login") window.location.reload();
    throw new Error(data?.error ?? "伺服器發生錯誤，請稍後再試");
  }
  return data as T;
}
