// 替任何帳號（包括管理員）產生密碼重設碼：
//   npm run reset-code -- <帳號>
// 網頁上只能替一般會員產生重設碼；管理員忘記密碼時用這個指令，你不會知道對方設定的新密碼
import { MongoClient } from "mongodb";
import { CODE_TTL_MS, randomDigits } from "../lib/one-time-code.ts";

const username = (process.argv[2] ?? "").trim().toLowerCase();
if (!username) {
  console.error("用法：npm run reset-code -- <帳號>");
  process.exit(1);
}

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
try {
  const db = client.db("mahjongscore");
  const user = await db.collection("users").findOne({ username }, { projection: { role: 1 } });
  if (!user) {
    console.error(`找不到帳號 ${username}`);
    process.exit(1);
  }

  const codes = db.collection("oneTimeCodes");
  await codes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  // 同一個帳號只保留最新的一組重設碼
  await codes.deleteMany({ purpose: "reset", targetUsername: username });

  let doc;
  for (let i = 0; i < 20 && !doc; i++) {
    const now = new Date();
    const candidate = {
      _id: randomDigits(),
      password: randomDigits(),
      purpose: "reset",
      targetUsername: username,
      allowAdmin: true, // 只有指令產生的重設碼可以重設管理員的密碼
      status: "pending",
      createdBy: "(指令)",
      createdAt: now,
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    };
    try {
      await codes.insertOne(candidate);
      doc = candidate;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  if (!doc) {
    console.error("目前有效的代碼太多，請稍後再試");
    process.exit(1);
  }

  const until = doc.expiresAt.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });
  console.log(`已產生帳號 ${username}（${user.role}）的密碼重設碼：`);
  console.log(`  帳號：${doc._id}`);
  console.log(`  密碼：${doc.password}`);
  console.log(`請對方在 ${until} 前到登入畫面輸入，就能自己設定新密碼。`);
} finally {
  await client.close();
}
