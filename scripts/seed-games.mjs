// 把 lib/mock-data.ts 的假資料匯入資料庫（已經有對局資料時不會執行）：npm run seed-games
// 只能用在開發用資料庫（名稱以 _dev 結尾），避免假資料混進正式資料
import { mockSessions } from "../lib/mock-data.ts";
import { connectDb } from "./db.mjs";

const { client, db, dbName } = connectDb();
if (!dbName.endsWith("_dev")) {
  console.error(`假資料只能匯入開發用資料庫（名稱以 _dev 結尾），目前是 ${dbName}，沒有匯入`);
  process.exit(1);
}

try {
  const games = db.collection("games");
  if (await games.findOne()) {
    console.log("資料庫已經有對局資料，沒有匯入");
  } else {
    await games.insertMany(mockSessions.map((s) => ({ _id: s.date, players: s.players })));
    console.log(`已匯入 ${mockSessions.length} 筆對局`);
  }
} finally {
  await client.close();
}
