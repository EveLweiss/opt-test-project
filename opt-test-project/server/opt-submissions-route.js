import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const SUBMISSION_FILE = path.join(DATA_DIR, "opt_submissions.jsonl");

export function registerOptSubmissionRoute(app) {
  app.post("/api/opt-submissions", async (req, res) => {
    try {
      const body = req.body || {};

      const submission = {
        submissionId: crypto.randomUUID(),
        savedAt: new Date().toISOString(),
        questionnaireVersion: body.questionnaireVersion || "opt_v1",
        clientSubmittedAt: body.clientSubmittedAt || null,
        respondent: body.respondent || {},
        answers: body.answers || {},
        flatAnswers: body.flatAnswers || {},
        operatingResult: body.operatingResult || null,
        valuingResult: body.valuingResult || null,
        fullStructureAnalysis: body.fullStructureAnalysis || null,
        summaryText: body.summaryText || "",
        aiInput: body.aiInput || null
      };

      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.appendFile(
        SUBMISSION_FILE,
        JSON.stringify(submission) + "\n",
        "utf8"
      );

      res.json({
        ok: true,
        submissionId: submission.submissionId,
        savedAt: submission.savedAt
      });
    } catch (error) {
      console.error("保存问卷结果失败：", error);
      res.status(500).json({
        ok: false,
        error: "保存问卷结果失败"
      });
    }
  });
}