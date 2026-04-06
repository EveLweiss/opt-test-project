const MODULE_LABELS = {
  abstraction_construction: "抽象—构建模块",
  abstraction_recognition: "抽象—认同模块",
  representation_construction: "表征—构建模块",
  representation_recognition: "表征—认同模块"
};

const DOMINANCE_LABELS = {
  none: "暂无主导模块",
  single_module_monopoly: "单模块垄断",
  single_module_lock_in: "单模块锁定",
  primary_dominant: "主模块明显占优",
  balanced_dual: "双模块相对平衡",
  dual_track_competition: "双轨并行竞争"
};

const FRICTION_LABELS = {
  recognition_construction_dual_pull: "认同与构建两侧同时拉扯",
  internal_external_sink_switching: "内向与外向出口之间切换频繁",
  abstraction_representation_dual_pull: "抽象与表征两侧同时拉扯",
  dual_module_competition: "两个模块竞争主导权",
  weak_module_closure: "主模块闭合度不足",
  asymmetric_primary_module: "主模块内部结构不均匀",
  single_module_lock_in: "系统容易锁死在单一主模块里",
  dual_track_competition: "双轨模块并行导致消耗",
  source_overextension: "高位源头承担过多输出任务",
  sink_overconvergence: "高位落点承受过多汇聚压力",
  dual_sink_pressure: "两个高位落点同时施压",
  dual_source_pressure: "两个高位源头同时施压",
  collapse_entry_outside_primary_module: "失稳入口落在主模块之外",
  fragile_compensation_route: "补位路线本身不够稳",
  high_switch_cost_compensation: "补位时切换成本很高"
};

const ALIGNMENT_LABELS = {
  same_primary_module: "主模块一致",
  same_secondary_module: "次模块一致",
  same_sink_axis: "落点主轴一致",
  same_source_axis: "源头主轴一致",
  same_sink_orientation: "出口朝向一致",
  same_source_orientation: "输入朝向一致",
  same_collapse_entry_module: "失稳入口模块一致"
};

const COMPARISON_MISMATCH_LABELS = {
  primary_module_mismatch: "主模块不同",
  secondary_module_mismatch: "次模块不同",
  sink_axis_mismatch: "落点主轴不同",
  source_axis_mismatch: "源头主轴不同",
  sink_orientation_mismatch: "出口朝向不同",
  source_orientation_mismatch: "输入朝向不同",
  collapse_entry_module_mismatch: "失稳入口模块不同"
};

const MISMATCH_LABELS = {
  mixed: "存在多层混合错位",
  recognition_vs_construction: "日常运行偏认同，但核心守住的是构建",
  external_vs_internal: "外部运行方式与内部守护方向不一致",
  abstraction_vs_representation: "抽象驱动与表征驱动之间存在明显错位",
  low_conflict_alignment: "两部分整体较一致"
};

const COMPENSATION_LABELS = {
  same_source_shift_sink: "保持原输入方式，改用另一种输出出口补位",
  same_sink_shift_source: "保持原目标出口，改换另一种输入来源补位",
  cross_module_reroute: "跨模块重路由补位，切换成本较高",
  same_family_reinforcement: "在同一家族内部加强原有路线"
};

const LEVEL_LABELS = {
  high: "高",
  medium: "中",
  low: "低"
};

function labelLevel(level) {
  return LEVEL_LABELS[level] || level || "暂无";
}

function labelModule(name) {
  return MODULE_LABELS[name] || name || "暂无";
}

function labelDominance(name) {
  return DOMINANCE_LABELS[name] || name || "暂无";
}

function labelMismatch(name) {
  return MISMATCH_LABELS[name] || name || "暂无";
}

function labelCompensationType(name) {
  return COMPENSATION_LABELS[name] || name || "暂无";
}

function labelFrictionList(list = []) {
  if (!list.length) return "暂无明显内部摩擦点。";
  return list.map((item) => FRICTION_LABELS[item] || item).join("；");
}

function labelAlignmentList(list = []) {
  if (!list.length) return "暂无明显高层一致项";
  return list.map((item) => ALIGNMENT_LABELS[item] || item).join("；");
}

function labelComparisonMismatchList(list = []) {
  if (!list.length) return "暂无明显高层错位";
  return list
    .map((item) => COMPARISON_MISMATCH_LABELS[item] || item)
    .join("；");
}

function pickComparisonMismatchLabels(list = []) {
  return list
    .filter((item) => COMPARISON_MISMATCH_LABELS[item])
    .map((item) => COMPARISON_MISMATCH_LABELS[item]);
}

function pickFrictionLabels(list = []) {
  return list
    .filter((item) => FRICTION_LABELS[item])
    .map((item) => FRICTION_LABELS[item]);
}

function formatModuleList(list = []) {
  if (!list.length) return "暂无";
  return list.map(labelModule).join(" → ");
}

export function buildReadableSummary(fullStructureAnalysis) {
  const {
    operatingAnalysis,
    valuingAnalysis,
    comparisonAnalysis,
    adviceAnalysis
  } = fullStructureAnalysis;

  const overview = `当前结果显示，这一份结构存在明显的“运行模块”与“核心守护模块”错位：日常运行更依赖${labelModule(
    operatingAnalysis.primaryModule?.name
  )}，而真正优先守住的则是${labelModule(
    valuingAnalysis.primaryModule?.name
  )}。两部分的总体错位类型被判为“${labelMismatch(
    comparisonAnalysis.mismatchType
  )}”，整体冲突程度为 ${labelLevel(comparisonAnalysis.conflictLevel)}。`;

  const operatingSummary = `Operating 部分的主模块是${labelModule(
    operatingAnalysis.primaryModule?.name
  )}，次模块是${labelModule(
    operatingAnalysis.secondaryModule?.name
  )}。当前主模块闭合度为 ${operatingAnalysis.primaryModule?.closureStrength ?? 0}，主导状态为“${labelDominance(
    operatingAnalysis.moduleDominance?.dominanceType
  )}”。这说明系统在日常运行时，较容易固定沿着这一条模块路线处理信息，而不是在多个模块之间平均切换。当前这一层最需要注意的内部摩擦包括：${labelFrictionList(
    operatingAnalysis.frictionPoints
  )}`;

  const valuingSummary = `Valuing 部分的主模块是${labelModule(
    valuingAnalysis.primaryModule?.name
  )}，次模块是${labelModule(
    valuingAnalysis.secondaryModule?.name
  )}。当前主模块闭合度为 ${valuingAnalysis.primaryModule?.closureStrength ?? 0}，主导状态为“${labelDominance(
    valuingAnalysis.moduleDominance?.dominanceType
  )}”。这说明系统真正不能接受失守的部分，主要集中在这一块，而不是平均分散在其他模块上。当前这一层需要关注的内部摩擦包括：${labelFrictionList(
    valuingAnalysis.frictionPoints
  )}`;

  const comparisonSummary = `两部分对照后，可以看到主模块、源头轴、落点轴、朝向以及失稳入口模块都存在明显错位。当前对照结果中的一致点主要是：${labelAlignmentList(
    comparisonAnalysis.alignments
  )}；主要错位点包括：${labelComparisonMismatchList(
    comparisonAnalysis.mismatches
  )}。这意味着系统平时用来运行的路线，并不是它最想守住的路线。`;

  const collapseSummary = `当前 Operating 的失稳入口是 ${operatingAnalysis.collapseProfile.entry}，首先打到的模块是 ${labelModule(
    operatingAnalysis.collapseProfile.entryModule
  )}，随后更可能扩散到 ${formatModuleList(
    operatingAnalysis.collapseProfile.spreadModules
  )}。Valuing 的失稳入口是 ${valuingAnalysis.collapseProfile.entry}，首先打到的模块是 ${labelModule(
    valuingAnalysis.collapseProfile.entryModule
  )}，随后更可能扩散到 ${formatModuleList(
    valuingAnalysis.collapseProfile.spreadModules
  )}。这说明两部分不仅核心模块不同，连进入失稳状态的路径也不一样。`;

  const adviceList = [
    `日常维护重点应放在 ${labelModule(
      adviceAnalysis.dailyMaintenance.targetModule
    )}。它目前的闭合度为 ${adviceAnalysis.dailyMaintenance.closureStrength}，同时又带有“${labelDominance(
      adviceAnalysis.dailyMaintenance.dominanceType
    )}”特征，所以维护重点不是一味继续强化它，而是避免它把系统长期锁死在单一反应模式里。`,
    `当前最需要缓冲的核心错位是“${labelMismatch(
      adviceAnalysis.frictionReduction.mismatchType
    )}”。更具体地说，高层错位主要包括：${
      pickComparisonMismatchLabels(adviceAnalysis.frictionReduction.focus).length
        ? pickComparisonMismatchLabels(adviceAnalysis.frictionReduction.focus).join("；")
        : "暂无明显高层错位"
    }；内部运行层面还需要优先处理：${
      pickFrictionLabels(adviceAnalysis.frictionReduction.focus).length
        ? pickFrictionLabels(adviceAnalysis.frictionReduction.focus).join("；")
        : "暂无明显内部摩擦"
    }`,
    `失稳预警要优先盯住 ${adviceAnalysis.collapsePrevention.entry} 进入 ${labelModule(
      adviceAnalysis.collapsePrevention.entryModule
    )} 这一段。一旦开始沿着 ${formatModuleList(
      adviceAnalysis.collapsePrevention.spreadModules
    )} 扩散，系统就更容易从局部问题扩大成整块模块失稳。`,
    `当前最可能的补位方式是 ${labelModule(
      adviceAnalysis.compensationCorrection.targetModule
    )}，其类型是“${labelCompensationType(
      adviceAnalysis.compensationCorrection.compensationType
    )}”。这意味着系统补位时并不是完全乱跳，而是有一条相对固定的替代路线。`,
    `长期调整的重点应放在为 ${labelModule(
      adviceAnalysis.longTermAdjustment.protectedModule
    )} 提供更稳定的现实出口。它当前的闭合度为 ${adviceAnalysis.longTermAdjustment.closureStrength}，同时也带有“${labelDominance(
      adviceAnalysis.longTermAdjustment.dominanceType
    )}”特征，所以需要的是创造合适条件让它稳定落地，而不是等它只在崩溃或高压时才被动浮现。`
  ];

  return {
    overview,
    operatingSummary,
    valuingSummary,
    comparisonSummary,
    collapseSummary,
    adviceList
  };
}