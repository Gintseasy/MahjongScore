// 把 lib/mock-data.ts 的假資料匯入資料庫（已經有對局資料時不會執行）：npm run seed-games
import { MongoClient } from "mongodb";
import { mockSessions } from "../lib/mock-data.ts";

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
try {
  const games = client.db("mahjongscore").collection("games");
  if (await games.findOne()) {
    console.log("資料庫已經有對局資料，沒有匯入");
  } else {
    await games.insertMany(mockSessions.map((s) => ({ _id: s.date, players: s.players })));
    console.log(`已匯入 ${mockSessions.length} 筆對局`);
  }
} finally {
  await client.close();
}
