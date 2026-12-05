import { handle } from "@/lib/server/api";
import { logout } from "@/lib/server/auth";

export function POST(request: Request) {
  return handle(request, async () => {
    await logout();
    return { ok: true };
  });
}
