import { handle, readJson, requireAdmin } from "@/lib/server/api";
import { deleteGame, updateGame, validateDate, validatePlayers } from "@/lib/server/games";

type Context = { params: Promise<{ date: string }> };

export function PUT(request: Request, { params }: Context) {
  return handle(request, async () => {
    await requireAdmin();
    const { date } = await params;
    const body = await readJson(request);
    await updateGame(validateDate(date), validatePlayers(body.players));
    return { ok: true };
  });
}

export function DELETE(request: Request, { params }: Context) {
  return handle(request, async () => {
    await requireAdmin();
    const { date } = await params;
    await deleteGame(validateDate(date));
    return { ok: true };
  });
}
