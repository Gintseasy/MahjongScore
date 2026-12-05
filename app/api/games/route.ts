import { handle, readJson, requireAdmin, requireUser } from "@/lib/server/api";
import { createGame, listGames, validateDate, validatePlayers } from "@/lib/server/games";

export function GET(request: Request) {
  return handle(request, async () => {
    await requireUser();
    return { games: await listGames() };
  });
}

export function POST(request: Request) {
  return handle(request, async () => {
    await requireAdmin();
    const body = await readJson(request);
    await createGame(validateDate(body.date), validatePlayers(body.players));
    return { ok: true };
  });
}
