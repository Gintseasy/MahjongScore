// 指令腳本共用的資料庫連線。連線位址與資料庫名稱都從環境變數讀取：
//   npm run xxx       → .env.local（開發用資料庫）
//   npm run xxx:prod  → .env.prod （正式用資料庫）
import { MongoClient } from "mongodb";

/** 連線並顯示目前操作的是哪個資料庫，避免把正式資料當成測試資料處理 */
export function connectDb() {
  const { MONGODB_URI: uri, MONGODB_DB: name } = process.env;
  if (!uri || !name) {
    console.error("缺少環境變數 MONGODB_URI 或 MONGODB_DB，請檢查 .env.local 或 .env.prod");
    process.exit(1);
  }
  console.log(`（資料庫：${name}）`);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  return { client, db: client.db(name), dbName: name };
}
