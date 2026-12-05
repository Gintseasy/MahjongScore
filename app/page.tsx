import { Suspense } from "react";
import { Dashboard } from "@/components/Dashboard";
import { LoginForm } from "@/components/LoginForm";
import { CodeForm } from "@/components/CodeForm";
import { getCodeSession, getCurrentUser } from "@/lib/server/auth";

export default function Home() {
  return (
    <main className="flex-1">
      <Suspense fallback={null}>
        <Gate />
      </Suspense>
    </main>
  );
}

/**
 * 在伺服器端確認登入狀態：已登入 → 主畫面；
 * 用邀請碼或重設碼登入 → 註冊或設定新密碼的畫面；其他 → 登入畫面
 */
async function Gate() {
  const user = await getCurrentUser();
  if (user) return <Dashboard user={user} />;
  const codeSession = await getCodeSession();
  return codeSession ? <CodeForm {...codeSession} /> : <LoginForm />;
}
