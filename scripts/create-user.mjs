// 建立帳號，或重設既有帳號的密碼與權限：
//   npm run create-user -- <帳號> <admin|member>
//   npm run create-user:prod -- <帳號> <admin|member>   （正式用資料庫）
import { createInterface } from "node:readline";
import { hashPassword, isValidPassword, isValidUsername, USERNAME_RULE } from "../lib/server/password.ts";
import { connectDb } from "./db.mjs";

const [name = "", role] = process.argv.slice(2);
const username = name.trim().toLowerCase();
if (!isValidUsername(username) || !["admin", "member"].includes(role)) {
  console.error(`用法：npm run create-user -- <帳號> <admin|member>\n${USERNAME_RULE}`);
  process.exit(1);
}

// 先顯示資料庫名稱再問密碼，輸入前就能確認是不是要操作的資料庫
const { client, db } = connectDb();

function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = () => {}; // 輸入時不顯示密碼
    rl.question("", (answer) => {
      rl.close();
      console.log();
      resolve(answer);
    });
  });
}

const password = await askHidden("密碼（至少 8 個字，輸入時不會顯示）：");
if (!isValidPassword(password)) {
  console.error("密碼至少 8 個字，且不能超過 72 bytes");
  process.exit(1);
}
if ((await askHidden("再輸入一次密碼：")) !== password) {
  console.error("兩次輸入的密碼不同");
  process.exit(1);
}

try {
  await db.collection("users").createIndex({ username: 1 }, { unique: true });
  const passwordHash = await hashPassword(password);
  const now = new Date();
  // passwordChangedAt：重設密碼後，這個帳號之前的登入全部失效
  await db
    .collection("users")
    .updateOne(
      { username },
      { $set: { passwordHash, role, passwordChangedAt: now }, $setOnInsert: { createdAt: now } },
      { upsert: true },
    );
  // 解除登入鎖定
  await db.collection("loginAttempts").deleteOne({ _id: username });
  console.log(`已設定帳號 ${username}（${role}）`);
} finally {
  await client.close();
}
