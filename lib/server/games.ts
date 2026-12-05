import "server-only";
import type { PlayerScore, Session } from "@/lib/types";
import { ApiError } from "./api";
import { games } from "./db";

// 檢查規則放在 lib/validation.ts，匯入腳本也會用到；錯誤由 handle() 轉成 400 回應
export { validateDate, validateName, validatePlayers } from "@/lib/validation";

export async function listGames(): Promise<Session[]> {
  const docs = await (await games()).find().sort({ _id: 1 }).toArray();
  return docs.map((d) => ({ date: d._id, players: d.players }));
}

export async function createGame(date: string, players: PlayerScore[]) {
  try {
    await (await games()).insertOne({ _id: date, players });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw new ApiError(409, "這一天已經有對局紀錄");
    throw error;
  }
}

export async function updateGame(date: string, players: PlayerScore[]) {
  const { matchedCount } = await (await games()).updateOne({ _id: date }, { $set: { players } });
  if (matchedCount === 0) throw new ApiError(404, "找不到這一天的對局紀錄");
}

export async function deleteGame(date: string) {
  const { deletedCount } = await (await games()).deleteOne({ _id: date });
  if (deletedCount === 0) throw new ApiError(404, "找不到這一天的對局紀錄");
}

/** 把所有對局中的玩家改名；新名稱已有人使用時拒絕，避免兩位玩家的紀錄混在一起 */
export async function renamePlayer(name: string, newName: string) {
  const collection = await games();
  if (name === newName) return;
  if (await collection.findOne({ "players.name": newName })) throw new ApiError(409, "這個名稱已經有玩家使用");
  const { matchedCount } = await collection.updateMany(
    { "players.name": name },
    { $set: { "players.$[p].name": newName } },
    { arrayFilters: [{ "p.name": name }] },
  );
  if (matchedCount === 0) throw new ApiError(404, "找不到這位玩家");
}
