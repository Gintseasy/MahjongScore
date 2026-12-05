import { handle, readJson, requireAdmin } from "@/lib/server/api";
import { renamePlayer, validateName } from "@/lib/server/games";

/** 修改玩家名稱，會套用到該玩家的所有對局 */
export function PUT(request: Request) {
  return handle(request, async () => {
    await requireAdmin();
    const { name, newName } = await readJson(request);
    await renamePlayer(validateName(name), validateName(newName));
    return { ok: true };
  });
}
