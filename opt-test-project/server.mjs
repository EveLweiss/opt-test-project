import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const BASE_RULES = `
你是 OPT 认知路径问卷的结构分析器，不是普通人格测试写手。

必须严格遵守：
1. 只能依据输入数据分析，不得编造用户经历、创伤、职业故事、家庭背景。
2. 所有路径只能写成“源头 -> 落点”。
3. 源头只有：Ai、Ae、Ri、Re。
4. 落点只有：Ci、Ce、Gi、Ge。
5. Operating 代表系统在日常运行中更容易采取或暴露出的处理方式。
6. Valuing 代表系统真正优先守住、最不能接受失守的部分。
7. 逆向序列代表系统失稳时更先被触发的回路。
8. 不允许使用 MBTI、功能堆栈、主辅劣等外部术语。
9. 输出必须简洁、结构化、可读，不要空泛夸奖。
`;

const OperatingSchema = z.object({
  core_sink: z.string(),
  secondary_sink: z.string(),
  source_focus: z.array(z.string()),
  path_cluster_summary: z.string(),
  mechanism_summary: z.string(),
  collapse_loop_summary: z.string(),
  tension_level: z.enum(["low", "medium", "high"]),
  tension_points: z.array(z.string()),
  risk_notes: z.array(z.string())
});

const ValuingSchema = z.object({
  core_sink: z.string(),
  secondary_sink: z.string(),
  source_focus: z.array(z.string()),
  path_cluster_summary: z.string(),
  mechanism_summary: z.string(),
  collapse_loop_summary: z.string(),
  tension_level: z.enum(["low", "medium", "high"]),
  tension_points: z.array(z.string()),
  risk_notes: z.array(z.string())
});

const ComparisonSchema = z.object({
  conflict_level: z.enum(["low", "medium", "high"]),
  consistency_level: z.enum(["low", "medium", "high"]),
  alignments: z.array(z.string()),
  mismatches: z.array(z.string()),
  reverse_loop_relation: z.string(),
  summary: z.string()
});

const HumanReportSchema = z.object({
  overview: z.string(),
  operating_text: z.string(),
  valuing_text: z.string(),
  comparison_text: z.string(),
  collapse_text: z.string(),
  suggestions: z.array(z.string()).length(3)
});

async function parseWithSchema(schemaName, schema, systemText, userText) {
  const response = await openai.responses.parse({
    model: "gpt-5.4",
    store: false,
    input: [
      { role: "system", content: systemText },
      { role: "user", content: userText }
    ],
    text: {
      format: zodTextFormat(schema, schemaName)
    }
  });

  return response.output_parsed;
}

app.post("/api/opt-analysis", async (req, res) => {
  try {
    const payload = req.body;

    const operatingStructure = await parseWithSchema(
      "operating_structure",
      OperatingSchema,
      `${BASE_RULES}

你现在只分析 Operating。
不要提 Valuing。
你要判断：
- 落点重心
- 主导路径聚集
- 日常运行机制
- 逆向回路意味着什么
- 内部张力高低
- 风险点
`,
      `请分析下面这份 Operating 数据：

${JSON.stringify(payload.operating, null, 2)}`
    );

    const valuingStructure = await parseWithSchema(
      "valuing_structure",
      ValuingSchema,
      `${BASE_RULES}

你现在只分析 Valuing。
不要提 Operating。
你要判断：
- 系统真正优先守住什么
- 主导路径聚集
- 核心敏感点
- 逆向回路意味着什么
- 内部张力高低
- 风险点
`,
      `请分析下面这份 Valuing 数据：

${JSON.stringify(payload.valuing, null, 2)}`
    );

    const comparisonStructure = await parseWithSchema(
      "comparison_structure",
      ComparisonSchema,
      `${BASE_RULES}

你现在只负责比较 Operating 和 Valuing 的异同。
重点判断：
- 二者是否一致
- 差异大不大
- 是否存在明显错位
- 系统冲突程度
- 两部分逆向回路之间的关系
`,
      `这是 Operating 结构分析：
${JSON.stringify(operatingStructure, null, 2)}

这是 Valuing 结构分析：
${JSON.stringify(valuingStructure, null, 2)}

这是原始对照指标：
${JSON.stringify(payload.comparison, null, 2)}

请做对照分析。`
    );

    const humanReport = await parseWithSchema(
      "human_report",
      HumanReportSchema,
      `${BASE_RULES}

你现在只负责把已经完成的结构分析转译成自然语言。
不得新增没有出现过的结构结论。
语言要求：
1. 中文自然、清晰、有人话感。
2. 保留分析性，不写成套话。
3. 分成 overview、operating_text、valuing_text、comparison_text、collapse_text、suggestions 五部分。
4. 建议必须具体，不要空泛安慰。
`,
      `这是已经完成的结构分析，请转译成人话：

Operating 结构分析：
${JSON.stringify(operatingStructure, null, 2)}

Valuing 结构分析：
${JSON.stringify(valuingStructure, null, 2)}

对照分析：
${JSON.stringify(comparisonStructure, null, 2)}`
    );

    res.json({
      ok: true,
      steps: {
        operating: operatingStructure,
        valuing: valuingStructure,
        comparison: comparisonStructure
      },
      report: humanReport
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      ok: false,
      error: error.message || "AI 分析生成失败"
    });
  }
});

app.listen(3001, () => {
  console.log("AI server is running at http://localhost:3001");
});
