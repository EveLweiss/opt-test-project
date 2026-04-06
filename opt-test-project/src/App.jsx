import { useEffect, useMemo, useRef, useState } from "react";
import { buildFullStructureAnalysis } from "./analysisEngine";
import { buildReadableSummary } from "./structureSummary";
import { buildAiInput } from "./aiInputBuilder";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

const QUESTIONNAIRE_VERSION = "opt_v1";

const DRAFT_STORAGE_KEY = `${QUESTIONNAIRE_VERSION}_draft`;

const questions = [
  {
    id: "Q4",
    section: "operating",
    prompt: "以下哪一种描述，最能代表你最常遇到的问题？",
    options: [
      {
        code: "Ci",
        description:
          "你习惯性地不去追求充分理解。即使有时会隐约感到困惑或怀疑，你也会下意识地抗拒继续深想。因此，当别人进一步追问细节时，你的大脑常常会一下子变得一片空白或混乱，无法作答，或者说得颠三倒四。"
      },
      {
        code: "Ce",
        description:
          "你在做事时经常很难真正开始。你缺乏动力，或者不知道该从哪里下手，也很容易虎头蛇尾，中途放弃。有时你会因此感到一种无力感，觉得自己做什么都没有用。即使内心焦虑，你仍然无法真正推动自己行动起来。"
      },
      {
        code: "Gi",
        description:
          "你很难面对自己真实的感受，并且认为按照主观标准做出的判断是偏颇而不可靠的。因此你常常强调自己非常客观，并主动忽视自己内心浮现出来的情绪。"
      },
      {
        code: "Ge",
        description:
          "你无法融入群体。你读不懂，或者会主动忽略环境中的潜规则，因此经常被认为不懂事、不讨喜，也可能被他人有意或无意地排斥，从而在相处中承受大量摩擦与情绪消耗。"
      }
    ]
  },
  {
    id: "Q5",
    section: "operating",
    prompt: "当你抗拒把一项任务继续推进时，最决定性的原因是，这项任务：",
    options: [
      {
        code: "Ai",
        description:
          "牺牲长远回报去换取短期收益。它只是暂时缓解了问题，而没有从根本上解决问题，甚至还可能埋下整体性崩塌的隐患。"
      },
      {
        code: "Ae",
        description:
          "缺乏原创性，不够新，也不够独特。它与现有成果或他人已有做法并没有本质区别，感觉只是机械重复和复制，没有任何突破感。"
      },
      {
        code: "Ri",
        description:
          "没有现成案例可以支撑，并且与已经过验证、广泛被认可的知识脱节。它无法嵌入一个可靠的既有标准之中。你甚至无法判断它是否有效，也无法判断它是否值得继续。"
      },
      {
        code: "Re",
        description:
          "短期内看不到结果，缺乏即时反馈，无法让你实时评估进度。它要求长期投入，但成效并不确定，最后甚至可能什么都得不到。"
      }
    ]
  },
  {
    id: "Q6",
    section: "operating",
    prompt: "当你无法顺畅地与他人相处时，最决定性的原因是：",
    options: [
      {
        code: "Ai",
        description:
          "对方的态度变化莫测、难以预测。你始终无法对这个人形成一个清晰的整体印象，也无法分辨对方的动机、倾向和底线。因此你不知道自己该采取什么态度，只能本能地拉开距离。"
      },
      {
        code: "Ae",
        description:
          "对方过于严肃，或者喜欢把小事上纲上线。你常常误判对方的容忍范围，无法准确把握表达尺度，于是在不恰当的时候说出了自己的想法，结果惹怒了对方，而你甚至仍不明白问题到底出在哪里。"
      },
      {
        code: "Ri",
        description:
          "对方极其古怪，和你见过的任何人都不一样。他们的言行完全脱离常识，充满荒谬而不合理的细节。你从根本上无法理解他们，也不再想继续尝试接受他们。"
      },
      {
        code: "Re",
        description:
          "对方过于拘谨，反应迟缓。你主动靠近时，对方却不给出任何回应。你无法捕捉他们的表情、语气或身体信号，读不懂现场情况，也无法及时调整自己的反应，于是互动变得越来越尴尬和僵硬。"
      }
    ]
  },
  {
    id: "Q7",
    section: "operating",
    prompt: "当你无论怎么努力都始终无法把一件事想明白时，最决定性的原因是：",
    options: [
      {
        code: "Ai",
        description:
          "你始终找不到一个足够完整、能够一次性解释所有现象的理由。整体之中存在缺失之处或内在矛盾。虽然你抓到了一些线索，但永远无法把完整图景拼起来。"
      },
      {
        code: "Ae",
        description:
          "可能性太多了，而且每一种看起来都说得通。于是很难确定到底哪一个才是真正正确的，你会卡在选择与排除之间。"
      },
      {
        code: "Ri",
        description:
          "现实中从未出现过类似情况。所有经验都失效了。没有任何具体证据支持某个结论，也没有现成的判断框架可以参照，因此一切都显得不可靠。"
      },
      {
        code: "Re",
        description:
          "这个想法缺乏现实可操作性。它无法通过实际行动或观察来验证。推论是否成立，你永远无法亲自确认。"
      }
    ]
  },
  {
    id: "Q8",
    section: "operating",
    prompt: "当你拒绝承认自己的感受时，最主要的原因是：",
    options: [
      {
        code: "Ai",
        description:
          "你的感受与你所相信的“正确”相冲突，可能会动摇你长期坚持的方向与信念，使你开始怀疑自己所有的判断。"
      },
      {
        code: "Ae",
        description:
          "你的感受让你意识到自己正在被同质化。你身上不可替代的那一部分正在被磨平，使你变成一个和人群难以区分的人，独特性被剥夺。"
      },
      {
        code: "Ri",
        description:
          "你的感受与你长期以来所认同的那个自己相冲突。那种感觉就像你变成了另一个人，从而对自己产生了强烈的疏离感。"
      },
      {
        code: "Re",
        description:
          "你的感受似乎和现实世界中正在发生的事无关，也不像是扎根于身体知觉或当前生理状态之中。它显得不真实，因此你无法把它当作真正可信的感受。"
      }
    ]
  },
  {
    id: "Q9",
    section: "operating",
    prompt: "当你彻底失去内在动力时，你最有可能本能地：",
    options: [
      {
        code: "Ai",
        description:
          "彻底放弃一切投入，不只是丢掉眼前的努力，也连同你曾经做出的选择和承诺一起舍弃。你会从根本上否定这个目标的价值，转身离开。"
      },
      {
        code: "Ae",
        description:
          "迅速转移注意力，并说服自己“我根本不在乎”，立刻沉浸到其他新的刺激之中，以覆盖那种失败感。"
      },
      {
        code: "Ri",
        description:
          "翻出过去的记忆和先前的成功，不断告诉自己“这本来就不是我的错”，或者“我早就知道事情会变成这样”，用过去的经验来否定当下失败的正当性。"
      },
      {
        code: "Re",
        description:
          "本能地试图通过打游戏、做手工、购物或吃好吃的东西之类的活动来填补空虚，用感官满足或现实中的即时反馈来安慰自己。"
      }
    ]
  },
  {
    id: "Q10",
    section: "valuing",
    prompt: "以下哪一种情况，对你来说最不能接受？",
    options: [
      {
        code: "Ci",
        description:
          "你无法厘清真相，也无法表达自己的观点。因此别人认为你缺乏独立思考能力，把你看作无知而肤浅的人。"
      },
      {
        code: "Ce",
        description:
          "一个项目彻底卡住，无法继续推进。其他人开始质疑你的能力与权威。"
      },
      {
        code: "Gi",
        description:
          "你周围的环境持续扭曲你的意志。你感觉自己正变成一个不像自己的人，觉得自己不再真实。"
      },
      {
        code: "Ge",
        description:
          "有人在不恰当的场合当众撕碎你的尊严，损害你在他人面前的形象。"
      }
    ]
  },
  {
    id: "Q11",
    section: "valuing",
    prompt: "当一个项目卡住、他人开始质疑你的能力时，以下哪种情况最让你无法接受？",
    options: [
      {
        code: "Ai",
        description:
          "团队没有清晰的目标和规划。大家在不同想法之间来回摇摆，凭冲动做事，不断改变方向，陷入局部问题之中，却丢失了整体结构。"
      },
      {
        code: "Ae",
        description:
          "遇到障碍时，人们拒绝接受新建议。他们把所有精力一口气压在单一方案上，然后又因为项目已经做到这里了，就坚持维持原来的做法，结果让整个团队陷在原地，根本找不到出路。"
      },
      {
        code: "Ri",
        description:
          "明明有现成案例，也有大量相似的实践经验可供参考，大家却无视这些近在眼前的前例和教训，一次又一次重复犯同样的错，在完全相同的地方反复绊倒。"
      },
      {
        code: "Re",
        description:
          "明明环境和现实条件一直在变化，大家却不去实际观察和收集新信息，而是直接假定现实“应该是什么样”。结果反应迟缓、效率低下，工作无法落地，团队不断投入无效努力却没有真正进展。"
      }
    ]
  },
  {
    id: "Q12",
    section: "valuing",
    prompt: "当你的颜面与名誉在公开场合受损时，以下哪种情境最令你无法接受？",
    options: [
      {
        code: "Ai",
        description:
          "“你为什么不早点说？你没长嘴吗？就是因为你什么都不肯说，才害得别人受伤。现在你打算怎么补偿？”"
      },
      {
        code: "Ae",
        description:
          "“你也太老古板、太无聊了吧。哪儿来的清朝僵尸？跟你这种人根本没法一起开心。”"
      },
      {
        code: "Ri",
        description:
          "“这不是常识吗？你怎么连这个都不知道？都这么大了还这么幼稚。”"
      },
      {
        code: "Re",
        description:
          "“你怎么反应这么慢？你是没有手没有脚吗？你为什么不帮忙？一点现场意识都没有。”"
      }
    ]
  },
  {
    id: "Q13",
    section: "valuing",
    prompt: "当你被当成一个缺乏独立思考能力、无知而肤浅的人时，以下哪种情境最令你无法接受？",
    options: [
      {
        code: "Ai",
        description:
          "别人告诉你，你整个思考方向从一开始就是错的。你所有的推理与努力，都成了“南辕北辙”的案例。你越想越错，最后别人直接下结论说：“你就是越想越错。”"
      },
      {
        code: "Ae",
        description:
          "有一个明摆着的角度，别人都看得出来，唯独你完全没注意到。于是你当场被驳倒，被认定为思路狭窄、只能困在单一视角里，看不到更广阔的东西。"
      },
      {
        code: "Ri",
        description:
          "别人指出你的论证根本没有现实案例支撑，你只会讲抽象原则。对方拿出各种个人经验和具体事例反驳你，直到你哑口无言。"
      },
      {
        code: "Re",
        description:
          "别人告诉你，你的想法完全脱离现实。你推出来的那些东西，在实际操作中毫无价值，于是群体当场认定你说的一切不过是空想。"
      }
    ]
  },
  {
    id: "Q14",
    section: "valuing",
    prompt: "当你发现自己已经不像自己、也不再真实时，以下哪种情境最令你无法接受？",
    options: [
      {
        code: "Ai",
        description:
          "你曾坚定捍卫的信念与原则、曾经清晰的理想与方向感，如今已经完全消失。你发现自己可以违背原本的底线，对任何事都不再强烈辩护，只会对自己说：‘已经无所谓了。’"
      },
      {
        code: "Ae",
        description:
          "你曾经新鲜、独特、自由的那个自己，早已消失不见。你变得越来越标准化，并不断安慰自己说‘大家都是这样的’，直到最后只剩下一张和别人一样、可以被替代的脸。"
      },
      {
        code: "Ri",
        description:
          "你意识到自己背叛了过去的自己，变成了那个过去的自己最不愿成为的人。你清楚地看到自己早已面目全非，而原来的那个自己永远都回不来了。"
      },
      {
        code: "Re",
        description:
          "你感到身心俱疲，再也无法自由地掌控自己的身体。你失去了照顾自己和体验生活的动力。哪怕面对美景或美食，也毫无尝试欲望，整个人生只剩下‘把一天挨过去’。"
      }
    ]
  },
  {
    id: "Q15",
    section: "valuing",
    prompt: "当你在上述情境中彻底崩溃时，你最有可能出现哪一种反应？",
    options: [
      {
        code: "Ai",
        description:
          "你会陷入整体性自我崩塌的灾难性想象之中。诸如‘全都完了’‘我活不下去了’‘这一切都没有意义’之类的想法会浮现在脑中。你甚至无法想象自己接下来该做什么，仿佛整个心智系统都完全断电了。"
      },
      {
        code: "Ae",
        description:
          "你会反复想象不同的可能性，不停在脑中跑出这样的念头：‘如果我早一点这么做……会不会不一样？’‘如果我现在这么做……未来会不会改变？’‘如果之后发生了什么……？’但每一种可能很快又会被你自己否定，最后只剩下一团纠结的混乱感，以及一种‘没有解法’的感觉，在脑中不断循环停不下来。"
      },
      {
        code: "Ri",
        description:
          "你会陷入对过去类似事件的反复回忆。那些曾被伤害、被拒绝或被抛下的经历会一一浮现。你会本能地用‘为什么这种事总会再次发生？’或‘这就是我的命吧’之类的想法，把当下的痛苦和以往的苦难连在一起。"
      },
      {
        code: "Re",
        description:
          "你会突然爆发出强烈的情绪反应，例如剧烈哭泣、发脾气、暴食、报复性熬夜、摔东西，或者猛地甩门离开。事后你往往甚至记不清自己当时到底是怎么失控的。"
      }
    ]
  }
];

const operatingQuestionIds = ["Q4", "Q5", "Q6", "Q7", "Q8", "Q9"];
const valuingQuestionIds = ["Q10", "Q11", "Q12", "Q13", "Q14", "Q15"];

const unitLabels = {
  Ai: "Ai（内向抽象）",
  Ae: "Ae（外向抽象）",
  Ri: "Ri（内向表征）",
  Re: "Re（外向表征）",
  Ci: "Ci（内向构建）",
  Ce: "Ce（外向构建）",
  Gi: "Gi（内向认同）",
  Ge: "Ge（外向认同）"
};

const resultConfig = {
  operating: {
    sinkQuestionId: "Q4",
    sourceQuestionMap: {
      Ce: "Q5",
      Ge: "Q6",
      Ci: "Q7",
      Gi: "Q8"
    },
    reverseQuestionId: "Q9"
  },
  valuing: {
    sinkQuestionId: "Q10",
    sourceQuestionMap: {
      Ce: "Q11",
      Ge: "Q12",
      Ci: "Q13",
      Gi: "Q14"
    },
    reverseQuestionId: "Q15"
  }
};

function createEmptyAnswerMap(question) {
  return Object.fromEntries(question.options.map((option) => [option.code, ""]));
}

function rankToOperatingSinkWeight(rank) {
  if (rank === "1") return 0.1;
  if (rank === "2") return 0.2;
  if (rank === "3") return 0.3;
  if (rank === "4") return 0.4;
  return 0;
}

function rankToValuingSinkWeight(rank) {
  if (rank === "1") return 0.4;
  if (rank === "2") return 0.3;
  if (rank === "3") return 0.2;
  if (rank === "4") return 0.1;
  return 0;
}

function rankToSourceWeight(rank) {
  if (rank === "1") return 4;
  if (rank === "2") return 3;
  if (rank === "3") return 2;
  if (rank === "4") return 1;
  return 0;
}

function getOrderedCodes(answerObj = {}, reverse = false) {
  return Object.entries(answerObj)
    .filter(([, rank]) => rank !== "")
    .sort((a, b) => {
      const rankA = Number(a[1]);
      const rankB = Number(b[1]);
      return reverse ? rankB - rankA : rankA - rankB;
    })
    .map(([code]) => code);
}

function computeOrderDistance(orderA = [], orderB = []) {
  const allCodes = ["Ci", "Ce", "Gi", "Ge"];
  const posA = Object.fromEntries(orderA.map((code, index) => [code, index]));
  const posB = Object.fromEntries(orderB.map((code, index) => [code, index]));

  return allCodes.reduce((sum, code) => {
    if (posA[code] == null || posB[code] == null) return sum;
    return sum + Math.abs(posA[code] - posB[code]);
  }, 0);
}

function computeOverlapRatio(listA = [], listB = [], keyGetter = (item) => item) {
  const setA = new Set(listA.map(keyGetter));
  const setB = new Set(listB.map(keyGetter));
  const union = new Set([...setA, ...setB]);

  if (union.size === 0) return 0;

  let intersection = 0;
  union.forEach((key) => {
    if (setA.has(key) && setB.has(key)) {
      intersection += 1;
    }
  });

  return Number((intersection / union.size).toFixed(2));
}

function computeSectionResult(sectionName, answers) {
  const config = resultConfig[sectionName];
  const sinkAnswer = answers[config.sinkQuestionId] || {};

  const sinkEntries = Object.entries(sinkAnswer)
    .filter(([, rank]) => rank !== "")
    .map(([sinkCode, sinkRank]) => ({
      sinkCode,
      sinkRank,
      sinkWeight:
        sectionName === "operating"
          ? rankToOperatingSinkWeight(sinkRank)
          : rankToValuingSinkWeight(sinkRank)
    }))
    .sort((a, b) => b.sinkWeight - a.sinkWeight);

  const sinkOrder = sinkEntries.map((item) => item.sinkCode);
  const sinkWeightMap = Object.fromEntries(
    sinkEntries.map((item) => [item.sinkCode, item])
  );

  const pathways = [];

  Object.entries(config.sourceQuestionMap).forEach(([sinkCode, questionId]) => {
    const sourceAnswer = answers[questionId] || {};
    const sinkInfo = sinkWeightMap[sinkCode];

    if (!sinkInfo) return;

    const sourceEntries = Object.entries(sourceAnswer)
      .filter(([, rank]) => rank !== "")
      .map(([sourceCode, sourceRank]) => ({
        sourceCode,
        sourceRank,
        sourceWeight: rankToSourceWeight(sourceRank)
      }))
      .sort((a, b) => b.sourceWeight - a.sourceWeight);

    sourceEntries.forEach((sourceItem) => {
      pathways.push({
        path: `${sourceItem.sourceCode} → ${sinkCode}`,
        sourceCode: sourceItem.sourceCode,
        sinkCode,
        sinkRank: sinkInfo.sinkRank,
        sourceRank: sourceItem.sourceRank,
        strength: Number((sinkInfo.sinkWeight * sourceItem.sourceWeight).toFixed(2))
      });
    });
  });

  pathways.sort((a, b) => {
    if (b.strength !== a.strength) return b.strength - a.strength;
    return a.path.localeCompare(b.path);
  });

  const reverseAnswer = answers[config.reverseQuestionId] || {};

  return {
    sinkOrder,
    reverseSequence: getOrderedCodes(reverseAnswer, false),
    pathways,
    topPathways: pathways.slice(0, 6)
  };
}

function normalizeAiReport(data) {
  if (!data) return "";
  if (typeof data === "string") return data;

  const keys = ["reportText", "report", "text", "result", "content", "message"];

  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  const nestedContent = data?.choices?.[0]?.message?.content;
  if (typeof nestedContent === "string" && nestedContent.trim()) {
    return nestedContent;
  }

  return "";
}

function getRankLabel(rank) {
  if (rank === "1") return "第1位";
  if (rank === "2") return "第2位";
  if (rank === "3") return "第3位";
  if (rank === "4") return "第4位";
  return "";
}

function flattenAnswers(answerMap = {}) {
  const flat = {};

  Object.entries(answerMap).forEach(([questionId, optionRanks]) => {
    Object.entries(optionRanks || {}).forEach(([code, rank]) => {
      flat[`${questionId}_${code}`] = rank || "";
    });
  });

  return flat;
}

function parseResponseText(rawText) {
  try {
    return rawText ? JSON.parse(rawText) : null;
  } catch {
    return rawText;
  }
}

function readDraftFromStorage() {
  if (typeof window === "undefined") return null;

  try {
    const rawDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!rawDraft) return null;

    const draft = JSON.parse(rawDraft);

    if (
      draft?.questionnaireVersion &&
      draft.questionnaireVersion !== QUESTIONNAIRE_VERSION
    ) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }

    // 已完成的结果页不再当作草稿恢复
    if (draft?.page === "finished") {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }

    return draft;
  } catch (error) {
    console.error("读取本地草稿失败：", error);
    return null;
  }
}

function hasDraftProgress({ nickname, ageGroup, occupation, answers, page, questionIndex }) {
  const hasAnswer = Object.values(answers || {}).some((answerObj) =>
    Object.values(answerObj || {}).some((value) => value !== "")
  );

  return Boolean(
    (nickname && nickname.trim()) ||
      ageGroup ||
      occupation ||
      hasAnswer ||
      page !== "respondent" ||
      questionIndex !== 0
  );
}

function App() {
  const initialDraftRef = useRef(null);

  if (initialDraftRef.current === null) {
    initialDraftRef.current = readDraftFromStorage();
  }

  const initialDraft = initialDraftRef.current;

  const [page, setPage] = useState(initialDraft?.page || "respondent");
  const [questionIndex, setQuestionIndex] = useState(
    typeof initialDraft?.questionIndex === "number" ? initialDraft.questionIndex : 0
  );
  const [nickname, setNickname] = useState(initialDraft?.nickname || "");
  const [ageGroup, setAgeGroup] = useState(initialDraft?.ageGroup || "");
  const [occupation, setOccupation] = useState(initialDraft?.occupation || "");
  const [answers, setAnswers] = useState(
    initialDraft?.answers && typeof initialDraft.answers === "object"
      ? initialDraft.answers
      : {}
  );
  const [showDeveloperPanels, setShowDeveloperPanels] = useState(false);
  const [aiState, setAiState] = useState({
    loading: false,
    text: "",
    error: "",
    raw: null
  });
  const [submitState, setSubmitState] = useState({
    loading: false,
    success: false,
    error: "",
    submissionId: "",
    savedAt: ""
  });

  const lastAutoSubmittedKeyRef = useRef("");

  const currentQuestion = questions[questionIndex] || null;

  const currentRanks = useMemo(() => {
    if (!currentQuestion) return {};
    return answers[currentQuestion.id] || createEmptyAnswerMap(currentQuestion);
  }, [answers, currentQuestion]);

  const selectedCount = Object.values(currentRanks).filter((value) => value !== "").length;
  const nextRank = selectedCount + 1;
  const isCurrentQuestionComplete =
    !!currentQuestion && Object.values(currentRanks).every((value) => value !== "");

  const operatingResult = useMemo(
    () => computeSectionResult("operating", answers),
    [answers]
  );

  const valuingResult = useMemo(
    () => computeSectionResult("valuing", answers),
    [answers]
  );

  const fullStructureAnalysis = useMemo(
    () =>
      buildFullStructureAnalysis({
        operatingResult,
        valuingResult
      }),
    [operatingResult, valuingResult]
  );

  const summaryText = useMemo(
    () => buildReadableSummary(fullStructureAnalysis),
    [fullStructureAnalysis]
  );

  const aiInput = useMemo(
    () => buildAiInput(fullStructureAnalysis),
    [fullStructureAnalysis]
  );

  const autoSubmitKey = useMemo(
    () =>
      JSON.stringify({
        nickname: nickname.trim(),
        ageGroup,
        occupation,
        answers
      }),
    [nickname, ageGroup, occupation, answers]
  );

  useEffect(() => {
  try {
    if (page === "finished") {
      return;
    }

    const draft = {
      questionnaireVersion: QUESTIONNAIRE_VERSION,
      savedAt: new Date().toISOString(),
      nickname,
      ageGroup,
      occupation,
      answers,
      page,
      questionIndex
    };

    if (!hasDraftProgress(draft)) {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      return;
    }

    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    console.log("已保存草稿：", draft);
  } catch (error) {
    console.error("保存本地草稿失败：", error);
  }
}, [nickname, ageGroup, occupation, answers, page, questionIndex]);

  function handleStart() {
    if (!nickname.trim() || !ageGroup || !occupation) {
      alert("请先完整填写 Q1–Q3。");
      return;
    }
    setPage("operatingIntro");
  }

  function handleOptionClick(questionId, code) {
    const question = questions.find((q) => q.id === questionId);
    if (!question) return;

    const currentQuestionAnswers =
      answers[questionId] || createEmptyAnswerMap(question);

    if (currentQuestionAnswers[code]) return;

    const filledCount = Object.values(currentQuestionAnswers).filter(
      (value) => value !== ""
    ).length;

    const newRank = String(filledCount + 1);

    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...currentQuestionAnswers,
        [code]: newRank
      }
    }));
  }

  function handleResetCurrentQuestion() {
    if (!currentQuestion) return;

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: createEmptyAnswerMap(currentQuestion)
    }));
  }

  function handlePrevious() {
    if (page !== "question") return;

    if (questionIndex === 0) {
      setPage("operatingIntro");
      return;
    }

    if (questionIndex === operatingQuestionIds.length) {
      setPage("valuingIntro");
      return;
    }

    setQuestionIndex((prev) => Math.max(0, prev - 1));
  }

  function handleNextQuestion() {
    if (!isCurrentQuestionComplete || !currentQuestion) {
      alert("请先完成当前题目的排序。");
      return;
    }

    const currentId = currentQuestion.id;
    const isLastOperatingQuestion =
      currentId === operatingQuestionIds[operatingQuestionIds.length - 1];
    const isLastValuingQuestion =
      currentId === valuingQuestionIds[valuingQuestionIds.length - 1];

    if (isLastOperatingQuestion) {
      setQuestionIndex(operatingQuestionIds.length);
      setPage("valuingIntro");
      return;
    }

    if (isLastValuingQuestion) {
      setPage("finished");
      return;
    }

    setQuestionIndex((prev) => prev + 1);
  }

  function getProgressText() {
    if (!currentQuestion) return "";

    if (operatingQuestionIds.includes(currentQuestion.id)) {
      const order = operatingQuestionIds.indexOf(currentQuestion.id) + 1;
      return `第一部分 · 第 ${order} / ${operatingQuestionIds.length} 题`;
    }

    if (valuingQuestionIds.includes(currentQuestion.id)) {
      const order = valuingQuestionIds.indexOf(currentQuestion.id) + 1;
      return `第二部分 · 第 ${order} / ${valuingQuestionIds.length} 题`;
    }

    return "";
  }

  function buildSubmissionPayload() {
    return {
      questionnaireVersion: QUESTIONNAIRE_VERSION,
      clientSubmittedAt: new Date().toISOString(),
      respondent: {
        nickname: nickname.trim(),
        ageGroup,
        occupation
      },
      answers,
      flatAnswers: flattenAnswers(answers),
      operatingResult,
      valuingResult,
      fullStructureAnalysis,
      summaryText,
      aiInput
    };
  }

  async function handleSubmitResults() {
    setSubmitState({
      loading: true,
      success: false,
      error: "",
      submissionId: "",
      savedAt: ""
    });

    try {
      const response = await fetch(`${API_BASE_URL}/api/opt-submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(buildSubmissionPayload())
      });

      const rawText = await response.text();
      const data = parseResponseText(rawText);

      if (!response.ok) {
        const message =
          (typeof data === "object" && data?.error) ||
          (typeof data === "string" && data) ||
          `请求失败（${response.status}）`;
        throw new Error(message);
      }

      if (typeof data === "object" && data?.ok === false) {
        throw new Error(data.error || "保存失败");
      }

      localStorage.removeItem(DRAFT_STORAGE_KEY);

      setSubmitState({
        loading: false,
        success: true,
        error: "",
        submissionId: data?.submissionId || "",
        savedAt: data?.savedAt || ""
      });
    } catch (error) {
      setSubmitState({
        loading: false,
        success: false,
        error: error?.message || "保存失败",
        submissionId: "",
        savedAt: ""
      });
    }
  }

  useEffect(() => {
    if (page !== "finished") return;
    if (!autoSubmitKey || autoSubmitKey === "{}") return;
    if (submitState.loading) return;
    if (lastAutoSubmittedKeyRef.current === autoSubmitKey) return;

    lastAutoSubmittedKeyRef.current = autoSubmitKey;
    handleSubmitResults();
  }, [page, autoSubmitKey, submitState.loading]);

  async function handleGenerateAiAnalysis() {
    setAiState({
      loading: true,
      text: "",
      error: "",
      raw: null
    });

    try {
      const response = await fetch(`${API_BASE_URL}/api/opt-translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          respondent: {
            nickname,
            ageGroup,
            occupation
          },
          aiInput
        })
      });

      const rawText = await response.text();
      const data = parseResponseText(rawText);

      if (!response.ok) {
        const message =
          (typeof data === "object" && data?.error) ||
          (typeof data === "string" && data) ||
          `请求失败（${response.status}）`;
        throw new Error(message);
      }

      if (typeof data === "object" && data?.ok === false) {
        throw new Error(data.error || "AI 分析失败");
      }

      const reportText = normalizeAiReport(data);

      if (!reportText) {
        throw new Error("接口返回成功，但没有拿到可显示的文本字段。请检查后端返回字段名。\n当前前端已兼容：reportText / report / text / result / content / message");
      }

      setAiState({
        loading: false,
        text: reportText,
        error: "",
        raw: data
      });
    } catch (error) {
      setAiState({
        loading: false,
        text: "",
        error: error?.message || "AI 分析失败",
        raw: null
      });
    }
  }

  const cardStyle = {
    marginTop: "24px",
    padding: "20px",
    border: "1px solid #ccc",
    borderRadius: "12px",
    backgroundColor: "#fafafa"
  };

  const primaryButtonStyle = {
    padding: "12px 24px",
    fontSize: "16px",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    backgroundColor: "#222",
    color: "white"
  };

  const secondaryButtonStyle = {
    padding: "10px 18px",
    fontSize: "14px",
    border: "1px solid #ccc",
    borderRadius: "10px",
    cursor: "pointer",
    backgroundColor: "white"
  };

  return (
    <div
      style={{
        padding: "40px",
        fontFamily:
          '"PingFang SC","Microsoft YaHei","Noto Sans SC",Arial,sans-serif',
        maxWidth: "900px",
        margin: "0 auto",
        lineHeight: 1.8,
        color: "#222"
      }}
    >
      <h1 style={{ marginBottom: "12px" }}>OPT 认知路径问卷</h1>

      {page === "respondent" && (
        <div>
          <p style={{ marginBottom: "24px" }}>
            请先填写基本信息，然后进入正式问卷。
          </p>

          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ fontSize: "20px", marginBottom: "10px" }}>Q1. 昵称</h2>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="请输入昵称"
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "16px",
                border: "1px solid #ccc",
                borderRadius: "10px",
                boxSizing: "border-box"
              }}
            />
          </div>

          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ fontSize: "20px", marginBottom: "10px" }}>Q2. 年龄段</h2>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "16px",
                border: "1px solid #ccc",
                borderRadius: "10px",
                boxSizing: "border-box"
              }}
            >
              <option value="">请选择年龄段</option>
              <option value="18–24">18–24</option>
              <option value="25–34">25–34</option>
              <option value="35–44">35–44</option>
              <option value="45–54">45–54</option>
              <option value="55–64">55–64</option>
              <option value="65+">65+</option>
            </select>
          </div>

          <div style={{ marginBottom: "28px" }}>
            <h2 style={{ fontSize: "20px", marginBottom: "10px" }}>
              Q3. 职业类型
            </h2>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "16px",
                border: "1px solid #ccc",
                borderRadius: "10px",
                boxSizing: "border-box"
              }}
            >
              <option value="">请选择职业类型</option>
              <option value="学生">学生</option>
              <option value="教育">教育</option>
              <option value="政府">政府</option>
              <option value="技术">技术</option>
              <option value="商业">商业</option>
              <option value="服务业">服务业</option>
              <option value="医疗健康">医疗健康</option>
              <option value="创意">创意</option>
              <option value="其他">其他</option>
            </select>
          </div>

          <button onClick={handleStart} style={primaryButtonStyle}>
            开始答题
          </button>
        </div>
      )}

      {page === "operatingIntro" && (
        <div>
          <h2>第一部分</h2>
          <p>
            接下来这一部分会询问：在你日常认知与行动过程中，哪一类问题最容易出现。
          </p>
          <p>
            每一题都需要你对四个选项进行排序。请按照“最符合”到“最不符合”的顺序，依次点击四个选项。
          </p>
          <button
            onClick={() => {
              setQuestionIndex(0);
              setPage("question");
            }}
            style={{ ...primaryButtonStyle, marginTop: "20px" }}
          >
            进入第一部分
          </button>
        </div>
      )}

      {page === "valuingIntro" && (
        <div>
          <h2>第二部分</h2>
          <p>
            接下来这一部分会询问：在不同的负面情境中，哪一种状态对你来说最不能接受。
          </p>
          <p>
            同样地，请按照“最不能接受”到“最能接受”的顺序，依次点击四个选项完成排序。
          </p>
          <button
            onClick={() => setPage("question")}
            style={{ ...primaryButtonStyle, marginTop: "20px" }}
          >
            进入第二部分
          </button>
        </div>
      )}

      {page === "question" && currentQuestion && (
        <div>
          <div style={{ marginBottom: "18px", color: "#666", fontSize: "14px" }}>
            {getProgressText()}
          </div>

          <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
            <button onClick={handlePrevious} style={secondaryButtonStyle}>
              返回上一页
            </button>

            <button onClick={handleResetCurrentQuestion} style={secondaryButtonStyle}>
              重置本题排序
            </button>
          </div>

          <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>
            {currentQuestion.id}
          </h2>
          <p style={{ fontSize: "18px", marginBottom: "10px" }}>
            {currentQuestion.prompt}
          </p>

          <div
            style={{
              marginBottom: "24px",
              padding: "14px 16px",
              backgroundColor: "#f6f6f6",
              borderRadius: "12px",
              border: "1px solid #e5e5e5"
            }}
          >
            {!isCurrentQuestionComplete ? (
              <p style={{ margin: 0 }}>
                请按顺序点击选项。当前请先选出：
                <strong>{` 第${nextRank}位 `}</strong>
              </p>
            ) : (
              <p style={{ margin: 0 }}>
                本题排序已完成。你可以直接进入下一题，或点击“重置本题排序”重新选择。
              </p>
            )}
          </div>

          <div style={{ display: "grid", gap: "16px" }}>
            {currentQuestion.options.map((option, index) => {
              const rank = currentRanks[option.code];
              const isSelected = rank !== "";

              return (
                <button
                  key={option.code}
                  onClick={() => handleOptionClick(currentQuestion.id, option.code)}
                  disabled={isSelected || isCurrentQuestionComplete}
                  style={{
                    textAlign: "left",
                    width: "100%",
                    padding: "20px",
                    borderRadius: "14px",
                    border: isSelected ? "2px solid #222" : "1px solid #ccc",
                    backgroundColor: isSelected ? "#f5f5f5" : "white",
                    cursor:
                      isSelected || isCurrentQuestionComplete ? "default" : "pointer"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "16px"
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontSize: "14px",
                          color: "#666",
                          marginBottom: "8px"
                        }}
                      >
                        选项 {String.fromCharCode(65 + index)}
                      </div>
                      <div style={{ fontSize: "16px" }}>{option.description}</div>
                    </div>

                    {isSelected && (
                      <span
                        style={{
                          display: "inline-block",
                          padding: "6px 12px",
                          borderRadius: "999px",
                          backgroundColor: "#222",
                          color: "white",
                          fontSize: "14px",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {getRankLabel(rank)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleNextQuestion}
            style={{ ...primaryButtonStyle, marginTop: "28px" }}
          >
            {currentQuestion.id === "Q15" ? "完成问卷" : "下一题"}
          </button>
        </div>
      )}

      {page === "finished" && (
        <div>
          <h2>问卷已完成</h2>
          <p>下面显示的是当前版本的基础结果页。</p>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "12px" }}>
            {!!submitState.error && (
              <button
                onClick={handleSubmitResults}
                disabled={submitState.loading}
                style={{
                  ...primaryButtonStyle,
                  backgroundColor: submitState.loading ? "#999" : "#0b6bcb",
                  cursor: submitState.loading ? "default" : "pointer"
                }}
              >
                {submitState.loading ? "正在重新保存..." : "重新保存结果"}
              </button>
            )}

            <button
              onClick={handleGenerateAiAnalysis}
              disabled={aiState.loading}
              style={{
                ...primaryButtonStyle,
                backgroundColor: aiState.loading ? "#999" : "#222",
                cursor: aiState.loading ? "default" : "pointer"
              }}
            >
              {aiState.loading ? "正在生成..." : "生成分析报告"}
            </button>

            <button
              onClick={() => setShowDeveloperPanels((prev) => !prev)}
              style={secondaryButtonStyle}
            >
              {showDeveloperPanels ? "隐藏开发者信息" : "显示开发者信息"}
            </button>
          </div>

          <div style={cardStyle}>
            <h3>分析报告</h3>

            {aiState.error && (
              <p style={{ marginTop: "16px", color: "#b00020", whiteSpace: "pre-wrap" }}>
                生成失败：{aiState.error}
              </p>
            )}

            {!!aiState.text && (
              <div
                style={{
                  marginTop: "24px",
                  padding: "18px",
                  borderRadius: "12px",
                  backgroundColor: "white",
                  border: "1px solid #e5e5e5",
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.8
                }}
              >
                {aiState.text}
              </div>
            )}

            {!aiState.loading && !aiState.error && !aiState.text && (
              <p style={{ color: "#666" }}>点击上方按钮后，分析报告会显示在这里。</p>
            )}
          </div>

          <div style={cardStyle}>
            <h3>第一部分（Operating）</h3>

            <p>
              <strong>落点顺序：</strong>
              {operatingResult.sinkOrder.length > 0
                ? operatingResult.sinkOrder
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>

            <p>
              <strong>逆向序列：</strong>
              {operatingResult.reverseSequence.length > 0
                ? operatingResult.reverseSequence
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>

            <h4>主导路径（前 6 条）</h4>
            {operatingResult.topPathways.length > 0 ? (
              operatingResult.topPathways.map((item) => (
                <p key={`op-${item.path}`}>
                  {unitLabels[item.sourceCode] || item.sourceCode}
                  {" → "}
                  {unitLabels[item.sinkCode] || item.sinkCode}
                  {"："}
                  {item.strength}
                </p>
              ))
            ) : (
              <p>暂无结果</p>
            )}
          </div>

          <div style={cardStyle}>
            <h3>第二部分（Valuing）</h3>

            <p>
              <strong>落点顺序：</strong>
              {valuingResult.sinkOrder.length > 0
                ? valuingResult.sinkOrder
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>

            <p>
              <strong>逆向序列：</strong>
              {valuingResult.reverseSequence.length > 0
                ? valuingResult.reverseSequence
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>

            <h4>主导路径（前 6 条）</h4>
            {valuingResult.topPathways.length > 0 ? (
              valuingResult.topPathways.map((item) => (
                <p key={`val-${item.path}`}>
                  {unitLabels[item.sourceCode] || item.sourceCode}
                  {" → "}
                  {unitLabels[item.sinkCode] || item.sinkCode}
                  {"："}
                  {item.strength}
                </p>
              ))
            ) : (
              <p>暂无结果</p>
            )}
          </div>

          <div style={cardStyle}>
            <h3>两部分对照</h3>
            <p>
              <strong>Operating：</strong>
              {operatingResult.sinkOrder.length > 0
                ? operatingResult.sinkOrder
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>
            <p>
              <strong>Valuing：</strong>
              {valuingResult.sinkOrder.length > 0
                ? valuingResult.sinkOrder
                    .map((code) => unitLabels[code] || code)
                    .join(" → ")
                : "暂无结果"}
            </p>
            <p>
              <strong>落点顺序距离：</strong>
              {computeOrderDistance(operatingResult.sinkOrder, valuingResult.sinkOrder)}
            </p>
            <p>
              <strong>主路径重合率：</strong>
              {computeOverlapRatio(
                operatingResult.topPathways,
                valuingResult.topPathways,
                (item) => `${item.sourceCode}->${item.sinkCode}`
              )}
            </p>
            <p>
              <strong>逆向序列重合率：</strong>
              {computeOverlapRatio(
                operatingResult.reverseSequence,
                valuingResult.reverseSequence,
                (item) => item
              )}
            </p>
          </div>

          {showDeveloperPanels && (
            <div style={{ marginTop: "24px", display: "grid", gap: "24px" }}>
              <div style={cardStyle}>
                <h3>AI 输入预览</h3>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontSize: "13px",
                    lineHeight: 1.6,
                    backgroundColor: "white",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #e5e5e5",
                    overflowX: "auto"
                  }}
                >
                  {JSON.stringify(aiInput, null, 2)}
                </pre>
              </div>

              <div style={cardStyle}>
                <h3>原始答题数据</h3>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontSize: "13px",
                    lineHeight: 1.6,
                    backgroundColor: "white",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #e5e5e5",
                    overflowX: "auto"
                  }}
                >
                  {JSON.stringify(
                    {
                      respondent: {
                        nickname,
                        ageGroup,
                        occupation
                      },
                      answers,
                      flatAnswers: flattenAnswers(answers)
                    },
                    null,
                    2
                  )}
                </pre>
              </div>

              <div style={cardStyle}>
                <h3>结构分析调试页</h3>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontSize: "13px",
                    lineHeight: 1.6,
                    backgroundColor: "white",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #e5e5e5",
                    overflowX: "auto"
                  }}
                >
                  {JSON.stringify(fullStructureAnalysis, null, 2)}
                </pre>
              </div>

              <div style={cardStyle}>
                <h3>AI 原始返回调试</h3>
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontSize: "13px",
                    lineHeight: 1.6,
                    backgroundColor: "white",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #e5e5e5",
                    overflowX: "auto"
                  }}
                >
                  {JSON.stringify(aiState.raw, null, 2)}
                </pre>
              </div>
            </div>
          )}

<div
  style={{
    marginTop: "16px",
    fontSize: "12px",
    color: "#888",
    textAlign: "right"
  }}
>
  {submitState.loading && <span>结果正在自动保存…</span>}

  {submitState.success && !submitState.loading && !submitState.error && (
    <span>结果已自动保存</span>
  )}

  {!!submitState.error && (
    <span style={{ color: "#b00020" }}>
      自动保存失败，可点击上方“重新保存结果”
    </span>
  )}
</div>

          <button
            onClick={() => {
              setQuestionIndex(questions.length - 1);
              setPage("question");
            }}
            style={{ ...secondaryButtonStyle, marginTop: "24px" }}
          >
            返回最后一题
          </button>

        </div>
      )}
    </div>
  );
}

export default App;