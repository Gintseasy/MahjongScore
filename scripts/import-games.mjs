// 從網站匯出的備份 CSV 還原對局資料：
//   npm run import-games -- <備份檔路徑>
// 先檢查整份檔案，有任何錯誤就整份不匯入；資料庫已經有對局時，會詢問如何處理重複的日期
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { MongoClient } from "mongodb";
import { BACKUP_HEADER, normalizeDate, parseCsv, parseScore, unescapeName } from "../lib/backup-csv.ts";
import { validateDate, validatePlayers, ValidationError } from "../lib/validation.ts";

const MAX_ERRORS_SHOWN = 20;

const file = process.argv[2];
if (!file) {
  console.error("用法：npm run import-games -- <備份檔路徑>");
  process.exit(1);
}

let text;
try {
  text = readFileSync(file, "utf8");
} catch {
  console.error(`讀不到檔案：${file}`);
  process.exit(1);
}

// ---------- 1. 讀取並檢查檔案 ----------

const rows = parseCsv(text);
const header = (rows[0] ?? []).slice(0, BACKUP_HEADER.length).map((c) => c.trim());
if (header.join(",") !== BACKUP_HEADER.join(",")) {
  console.error(`這不是本程式匯出的備份檔：第一列應為「${BACKUP_HEADER.join(",")}」`);
  process.exit(1);
}

/** [5, 6, 7, 9] → "5～7、9" */
function formatLines(lines) {
  const parts = [];
  for (let i = 0; i < lines.length; i++) {
    let j = i;
    while (j + 1 < lines.length && lines[j + 1] === lines[j] + 1) j++;
    parts.push(i === j ? `${lines[i]}` : `${lines[i]}～${lines[j]}`);
    i = j;
  }
  return parts.join("、");
}

// 依日期分組；同一天的資料不一定要相鄰（例如在 Excel 裡依玩家排序過）
const groups = new Map();
const errors = [];
rows.slice(1).forEach((cells, index) => {
  if (cells.every((c) => c.trim() === "")) return; // Excel 常留下空白列
  const line = index + 2;
  const [rawDate = "", rawName = "", rawScore = ""] = cells;
  const date = normalizeDate(rawDate);
  let group = groups.get(date);
  if (!group) groups.set(date, (group = { lines: [], players: [], hasError: false }));
  group.lines.push(line);

  const score = parseScore(rawScore);
  if (score === null) {
    errors.push(`第 ${line} 列：分數「${rawScore}」不是整數`);
    group.hasError = true;
    return;
  }
  group.players.push({ name: unescapeName(rawName), score });
});

const docs = [];
for (const [date, group] of groups) {
  if (group.hasError) continue;
  try {
    docs.push({ _id: validateDate(date), players: validatePlayers(group.players) });
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    errors.push(`第 ${formatLines(group.lines)} 列（${date || "空白日期"}）：${error.message}`);
  }
}

if (errors.length > 0) {
  console.error(`檔案有 ${errors.length} 個錯誤：`);
  for (const e of errors.slice(0, MAX_ERRORS_SHOWN)) console.error(`  ${e}`);
  if (errors.length > MAX_ERRORS_SHOWN) console.error(`  …還有 ${errors.length - MAX_ERRORS_SHOWN} 個錯誤`);
  console.error("沒有匯入任何資料，請修正後再試一次");
  process.exit(1);
}
if (docs.length === 0) {
  console.error("檔案裡沒有任何對局資料，沒有匯入");
  process.exit(1);
}

docs.sort((a, b) => a._id.localeCompare(b._id));
console.log(`檔案檢查通過：${docs.length} 天的對局（${docs[0]._id} ~ ${docs.at(-1)._id}）`);

// ---------- 2. 寫入資料庫 ----------

/** 一行一行讀取輸入；輸入結束或按 Ctrl+C 都當作取消，不會卡住 */
async function askChoice() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.on("SIGINT", () => rl.close());
  const prompt = () => process.stdout.write("請輸入 1～4：");
  prompt();
  try {
    for await (const line of rl) {
      const answer = line.trim();
      if (["1", "2", "3", "4"].includes(answer)) return answer;
      console.log("請輸入 1、2、3 或 4");
      prompt();
    }
    console.log();
    return "4";
  } finally {
    rl.close();
  }
}

const replaceAll = (games) =>
  games.bulkWrite(docs.map((d) => ({ replaceOne: { filter: { _id: d._id }, replacement: { players: d.players }, upsert: true } })));

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
try {
  const games = client.db("mahjongscore").collection("games");
  const existing = new Set((await games.find({}, { projection: { _id: 1 } }).toArray()).map((d) => d._id));

  if (existing.size === 0) {
    await games.insertMany(docs);
    console.log(`已匯入 ${docs.length} 天的對局`);
  } else {
    const duplicates = docs.filter((d) => existing.has(d._id)).length;
    console.log();
    console.log(`⚠ 資料庫裡已經有 ${existing.size} 天的對局資料，其中 ${duplicates} 天和匯入的資料重複。`);
    console.log("請選擇處理方式：");
    console.log(`  1. 只留匯入的資料：清空全部對局資料再匯入（現有的 ${existing.size} 天都會被刪除）`);
    console.log("  2. 取代重覆資料：匯入資料，遇到同一天的舊資料直接覆蓋");
    console.log("  3. 重覆資料跳過：匯入資料，遇到同一天的舊資料跳過不修改");
    console.log("  4. 取消：不匯入資料");
    const choice = await askChoice();

    if (choice === "1") {
      // 先寫入匯入的資料，再刪除其他日期：中途斷線時不會變成資料全空
      await replaceAll(games);
      const { deletedCount } = await games.deleteMany({ _id: { $nin: docs.map((d) => d._id) } });
      console.log(`已匯入 ${docs.length} 天的對局，並刪除 ${deletedCount} 天不在備份裡的舊資料`);
    } else if (choice === "2") {
      const result = await replaceAll(games);
      console.log(`已匯入 ${docs.length} 天的對局：新增 ${result.upsertedCount} 天，覆蓋 ${result.matchedCount} 天`);
    } else if (choice === "3") {
      const result = await games.bulkWrite(
        docs.map((d) => ({
          updateOne: { filter: { _id: d._id }, update: { $setOnInsert: { players: d.players } }, upsert: true },
        })),
      );
      console.log(`新增 ${result.upsertedCount} 天的對局，跳過 ${docs.length - result.upsertedCount} 天重複的日期`);
    } else {
      console.log("已取消，沒有匯入任何資料");
    }
  }
} finally {
  await client.close();
}
