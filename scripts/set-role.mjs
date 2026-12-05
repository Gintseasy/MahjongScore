// 修改帳號權限（不會動到密碼）：
//   npm run set-role -- <帳號> <admin|member>
// 用途：朋友先用邀請碼註冊成會員，再用這個指令升級成管理員，這樣你不會知道他的密碼
import { MongoClient } from "mongodb";

const [name = "", role] = process.argv.slice(2);
const username = name.trim().toLowerCase();
if (!username || !["admin", "member"].includes(role)) {
  console.error("用法：npm run set-role -- <帳號> <admin|member>");
  process.exit(1);
}

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
try {
  const users = client.db("mahjongscore").collection("users");
  const user = await users.findOne({ username }, { projection: { role: 1 } });
  if (!user) {
    console.error(`找不到帳號 ${username}`);
    process.exitCode = 1;
  } else if (user.role === role) {
    console.log(`帳號 ${username} 本來就是 ${role}，沒有變更`);
  } else {
    await users.updateOne({ username }, { $set: { role } });
    // 權限每次都從資料庫讀取，所以對方重新整理網頁就會生效，不用重新登入
    console.log(`已將帳號 ${username} 從 ${user.role} 改為 ${role}（對方重新整理網頁即生效）`);
  }
} finally {
  await client.close();
}
