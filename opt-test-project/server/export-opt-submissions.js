import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const INPUT_FILE = path.join(DATA_DIR, "opt_submissions.jsonl");
const OUTPUT_FILE = path.join(DATA_DIR, "opt_submissions.csv");

function safeJsonParse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function csvEscape(value) {
  if (value == null) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function flattenSubmission(item) {
  const row = {
    submissionId: item.submissionId || "",
    savedAt: item.savedAt || "",
    questionnaireVersion: item.questionnaireVersion || "",
    clientSubmittedAt: item.clientSubmittedAt || "",

    nickname: item.respondent?.nickname || "",
    ageGroup: item.respondent?.ageGroup || "",
    occupation: item.respondent?.occupation || ""
  };

  const flatAnswers = item.flatAnswers || {};
  for (const [key, value] of Object.entries(flatAnswers)) {
    row[key] = value;
  }

  row.operating_sinkOrder = (item.operatingResult?.sinkOrder || []).join(">");
  row.operating_reverseSequence = (item.operatingResult?.reverseSequence || []).join(">");

  row.valuing_sinkOrder = (item.valuingResult?.sinkOrder || []).join(">");
  row.valuing_reverseSequence = (item.valuingResult?.reverseSequence || []).join(">");

  const opTop = item.operatingResult?.topPathways || [];
  const valTop = item.valuingResult?.topPathways || [];

  for (let i = 0; i < 6; i++) {
    const op = opTop[i];
    const val = valTop[i];

    row[`operating_topPath_${i + 1}`] = op?.path || "";
    row[`operating_topStrength_${i + 1}`] = op?.strength ?? "";

    row[`valuing_topPath_${i + 1}`] = val?.path || "";
    row[`valuing_topStrength_${i + 1}`] = val?.strength ?? "";
  }

  return row;
}

async function main() {
  const raw = await fs.readFile(INPUT_FILE, "utf8");
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const records = lines
    .map(safeJsonParse)
    .filter(Boolean);

  if (records.length === 0) {
    console.log("没有可导出的记录。");
    return;
  }

  const rows = records.map(flattenSubmission);

  const preferredHeaders = [
    "submissionId",
    "savedAt",
    "questionnaireVersion",
    "clientSubmittedAt",
    "nickname",
    "ageGroup",
    "occupation"
  ];

  const dynamicHeaders = new Set();
  for (const row of rows) {
    Object.keys(row).forEach((key) => {
      if (!preferredHeaders.includes(key)) {
        dynamicHeaders.add(key);
      }
    });
  }

  const answerHeaders = Array.from(dynamicHeaders)
    .filter((key) => /^Q\d+_/.test(key))
    .sort((a, b) => {
      const matchA = a.match(/^Q(\d+)_(.+)$/);
      const matchB = b.match(/^Q(\d+)_(.+)$/);
      const qA = Number(matchA?.[1] || 0);
      const qB = Number(matchB?.[1] || 0);
      if (qA !== qB) return qA - qB;
      return a.localeCompare(b);
    });

  const otherHeaders = Array.from(dynamicHeaders)
    .filter((key) => !/^Q\d+_/.test(key))
    .sort();

  const headers = [...preferredHeaders, ...answerHeaders, ...otherHeaders];

  const csvLines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) =>
      headers.map((header) => csvEscape(row[header] ?? "")).join(",")
    )
  ];

  await fs.writeFile(OUTPUT_FILE, csvLines.join("\n"), "utf8");

  console.log(`导出完成：${OUTPUT_FILE}`);
  console.log(`共导出 ${rows.length} 条记录`);
}

main().catch((error) => {
  console.error("导出失败：", error);
  process.exit(1);
});