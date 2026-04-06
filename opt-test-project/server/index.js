import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { registerOptSubmissionRoute } from "./opt-submissions-route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true
  })
);

app.use(express.json({ limit: "2mb" }));

registerOptSubmissionRoute(app);

function extractJson(text = "") {
  if (!text) return null;

  const cleaned = String(text)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      const maybeJson = cleaned.slice(start, end + 1);
      try {
        return JSON.parse(maybeJson);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeRawText(raw) {
  if (!raw) return "";

  if (typeof raw === "string") return raw;

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item?.text === "string") return item.text;
        if (typeof item?.content === "string") return item.content;
        return JSON.stringify(item);
      })
      .join("\n");
  }

  if (typeof raw === "object") {
    if (typeof raw.text === "string") return raw.text;
    return JSON.stringify(raw);
  }

  return String(raw);
}

function isPlainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function mapChineseReportToFrontend(parsed) {
  if (!parsed || typeof parsed !== "object") {
    return {
      overview: "",
      operating_text: "",
      valuing_text: "",
      comparison_text: "",
      collapse_text: "",
      suggestions: []
    };
  }

  const overview =
    parsed?.["总体概括"] ??
    parsed?.["认知系统特征"] ??
    "";

  const operatingText =
    parsed?.["日常运行"] ??
    [
      parsed?.["日常运转方式"]?.["核心特质"],
      parsed?.["日常运转方式"]?.["思维惯性"],
      parsed?.["日常运转方式"]?.["固有局限"]
    ]
      .filter(Boolean)
      .join("\n\n");

  const valuingText =
    parsed?.["核心重视"] ??
    [
      parsed?.["内心真实渴望"]?.["核心需求"],
      parsed?.["内心真实渴望"]?.["目标"],
      parsed?.["内心真实渴望"]?.["模式"]
    ]
      .filter(Boolean)
      .join("\n\n");

  const comparisonText =
    parsed?.["两者关系"] ??
    [
      parsed?.["面临的核心张力"]?.["模式错位"],
      parsed?.["面临的核心张力"]?.["能量冲突"],
      parsed?.["面临的核心张力"]?.["耗能与补偿"]
    ]
      .filter(Boolean)
      .join("\n\n");

  const collapseText =
    parsed?.["失稳风险"] ??
    parsed?.["需要警惕的脆弱点"] ??
    "";

  let suggestions = [];

  if (Array.isArray(parsed?.["调整建议"])) {
    suggestions = parsed["调整建议"].filter(
      (item) => typeof item === "string" && item.trim()
    );
  } else if (parsed?.["建议"] && typeof parsed["建议"] === "object") {
    suggestions = Object.values(parsed["建议"]).filter(
      (item) => typeof item === "string" && item.trim()
    );
  }

  return {
    overview,
    operating_text: operatingText,
    valuing_text: valuingText,
    comparison_text: comparisonText,
    collapse_text: collapseText,
    suggestions
  };
}

function buildMessages({ respondent, aiInput }) {
  return [
    {
      role: "system",
      content: `
你是 OPT 结果的中文报告写作者。

输入给你的 aiInput，已经是前端根据 OPT 理论预先计算好的结构结果。
你要根据结果，写出一份自然、准确、适合展示给普通用户阅读的中文分析报告。

【OPT 的最小概念背景】

一、源头单元是“认知从哪里起动”，不是人格标签
1. Ai
表示更容易从整体趋势、系统结构、方向感开始起动。
重点是模式识别、趋势判断、系统前瞻。
不是理性、规划、保守。

2. Ae
表示更容易从外部触发出的联想、变化和可能性生成开始起动。
重点是可能性展开、连接、重组、多路径并存。
不是幻想、理想化、想太多。

3. Ri
表示更容易从熟悉经验、自我记忆和内部参照开始判断。
重点是熟悉感、自传式经验、内部印象。
不是经验主义、传统主义、复古。

4. Re
表示更容易先去感知现场变化、外界反馈和现实节奏。
重点是即时同步、现场感、外部变化感知。
不是实践、动手、行动派。

二、落点单元是“系统最后落在哪里”，不是人格标签
1. Gi
表示最后会落到对自我真实感、内在一致性、身份感的确认上。
不是感性、自恋、情绪化。

2. Ge
表示最后会落到对关系位置、环境秩序、是否合宜的确认上。
不是社交、讨好、外向。

3. Ci
表示最后会落到把事情看清、理顺和建立理解框架上。
不是理性脑、分析狂。

4. Ce
表示最后会落到把事情组织起来、推动出去并真正落地上。
不是单纯执行力人格，也不是外控。

三、特别注意抽象类源头
Ai / Ae 的“内向 / 外向”不要机械理解为信息来自内部还是外部。
更适合把它们理解为两种抽象组织方式：
- Ai 更偏收束、整合、压缩成稳定结构
- Ae 更偏展开、联想、生成多种可能

四、你会看到的一些字段
1. operating
表示平时怎么运转，是“日常运行方式”。

2. valuing
表示内心真正优先守住什么，是“核心重视方向”。

3. comparison
表示日常运行方式与核心重视方向是否一致，冲突在哪里。

4. advice
表示维护重点、摩擦降低重点、早期失稳预警点、补偿修正方向、长期调整方向。

5. sourceAxis / sourceOrientation
两者必须结合理解：
- abstraction + internal：更偏收束式抽象
- abstraction + external：更偏展开式抽象
- representation + internal：更偏内部参照、熟悉感
- representation + external：更偏现场反馈、现实节奏

6. sinkAxis / sinkOrientation
两者必须结合理解：
- recognition + internal：更偏内在一致性确认
- recognition + external：更偏外部合宜性确认
- construction + internal：更偏内部理清与建构
- construction + external：更偏外部落实与推进

7. 常见标签
- single_module_lock_in：系统长期集中依赖同一套方式，惯性强，切换成本高
- fragile_compensation_route：补位路线存在，但不稳定，容易短暂缓解后再次失衡
- recognition_vs_construction：一边更偏确认和校准，一边更偏整理和建构，形成明显错位
- same_source_shift_sink：起点没变，只是把结果改投到另一种出口
- same_sink_shift_source：终点没变，但换了一种起点来供给
- cross_module_reroute：整条路线明显改道

8. 数值字段
- closureStrength 越高：这套方式越容易自我闭合、长期占主导、越难切换
- dominanceScore 越高：该模块越明显占主导
- moduleAsymmetry 越高：内部越不均衡，越容易偏向单侧使用

9. collapseProfile
- entry：最容易先出问题的入口
- entryModule：最先失稳的模块
- spreadModules：失稳后最容易扩散到哪些模块

【写法要求】
语言流畅自然，不使用任何术语和符号。
做深度且完整的结构分析，不要遗漏信息，不要复述输入的数据和内容,必须精准理解模型概念，可在结构已知的基础上适当展开。
根据分析给出相应建议。

      `.trim()
    },
    {
      role: "user",
      content: JSON.stringify(
        {
          respondent,
          aiInput,
          task: "请只根据 aiInput 写出自然、可展示、像真人写的中文分析报告。不要重新计算，不要解释术语，不要写成概念说明书。"
        },
        null,
        2
      )
    }
  ];
}

function buildRepairMessages(rawText) {
  return [
    {
      role: "system",
      content: `
你是 JSON 修复器。
你的任务不是重写内容，而是把用户给出的文本整理成一个合法 JSON 对象。

要求：
1. 只能输出一个 JSON 对象
2. 不要输出代码块
3. 不要输出解释
4. 其余字段内容必须保持中文
      `.trim()
    },
    {
      role: "user",
      content: rawText
    }
  ];
}

async function callModel(messages) {
  const requestBody = {
    model: process.env.LLM_MODEL,
    messages
  };

  const response = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.LLM_API_KEY}`
    },
    body: JSON.stringify(requestBody)
  });

  const data = await response.json();
  return { response, data };
}

app.post("/api/opt-translate", async (req, res) => {
  try {
    const { respondent, aiInput } = req.body || {};

    if (!respondent) {
      return res.status(400).json({
        ok: false,
        error: "缺少 respondent"
      });
    }

    if (!isPlainObject(aiInput)) {
      return res.status(400).json({
        ok: false,
        error: "缺少 aiInput"
      });
    }

    const firstPass = await callModel(buildMessages({ respondent, aiInput }));

    if (!firstPass.response.ok) {
      return res.status(500).json({
        ok: false,
        error:
          firstPass.data?.error?.message ||
          firstPass.data?.message ||
          "模型接口调用失败"
      });
    }

    const rawContent =
      firstPass.data?.choices?.[0]?.message?.content ||
      firstPass.data?.output?.[0]?.content?.[0]?.text ||
      firstPass.data?.output?.[0]?.content ||
      "";

    const rawText = normalizeRawText(rawContent);

    console.log("===== OPT RAW OUTPUT =====");
    console.log(rawText);
    console.log("===== END OPT RAW OUTPUT =====");

    let parsed = extractJson(rawText);

    if (!parsed) {
      const repairPass = await callModel(buildRepairMessages(rawText));

      if (!repairPass.response.ok) {
        return res.status(500).json({
          ok: false,
          error:
            repairPass.data?.error?.message ||
            repairPass.data?.message ||
            "模型没有返回合法 JSON，且修复失败",
          raw: rawText
        });
      }

      const repairedContent =
        repairPass.data?.choices?.[0]?.message?.content ||
        repairPass.data?.output?.[0]?.content?.[0]?.text ||
        repairPass.data?.output?.[0]?.content ||
        "";

      const repairedText = normalizeRawText(repairedContent);

      console.log("===== OPT REPAIRED OUTPUT =====");
      console.log(repairedText);
      console.log("===== END OPT REPAIRED OUTPUT =====");

      parsed = extractJson(repairedText);

      if (!parsed) {
        return res.status(500).json({
          ok: false,
          error: "模型没有返回合法 JSON",
          raw: rawText,
          repairedRaw: repairedText
        });
      }
    }

    const report = mapChineseReportToFrontend(parsed);

    return res.json({
      ok: true,
      reportText: rawText,
      report,
      rawReport: parsed
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message || "服务器内部错误"
    });
  }
});

app.listen(PORT, () => {
  console.log(`OPT API server running on port ${PORT}`);
});