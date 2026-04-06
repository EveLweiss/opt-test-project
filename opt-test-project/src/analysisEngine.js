const SOURCES = ["Ai", "Ae", "Ri", "Re"];
const SINKS = ["Ci", "Ce", "Gi", "Ge"];

const INTERNAL_SINKS = ["Ci", "Gi"];
const EXTERNAL_SINKS = ["Ce", "Ge"];

const ABSTRACTION_SOURCES = ["Ai", "Ae"];
const REPRESENTATION_SOURCES = ["Ri", "Re"];

const STRONG_PATH_THRESHOLD = 0.8;
const MEDIUM_PATH_THRESHOLD = 0.4;

const MODULE_DEFS = {
  abstraction_construction: {
    sources: ["Ai", "Ae"],
    sinks: ["Ci", "Ce"]
  },
  abstraction_recognition: {
    sources: ["Ai", "Ae"],
    sinks: ["Gi", "Ge"]
  },
  representation_construction: {
    sources: ["Ri", "Re"],
    sinks: ["Ci", "Ce"]
  },
  representation_recognition: {
    sources: ["Ri", "Re"],
    sinks: ["Gi", "Ge"]
  }
};

function round(value) {
  return Number((value || 0).toFixed(2));
}

function sum(values = []) {
  return round(values.reduce((acc, value) => acc + (value || 0), 0));
}

function uniqueArray(items = []) {
  return [...new Set(items)];
}

function emptyMatrix() {
  return Object.fromEntries(
    SOURCES.map((source) => [
      source,
      Object.fromEntries(SINKS.map((sink) => [sink, 0]))
    ])
  );
}

function buildMatrix(pathways = []) {
  const matrix = emptyMatrix();

  pathways.forEach((item) => {
    const { sourceCode, sinkCode, strength } = item;
    if (
      matrix[sourceCode] &&
      typeof matrix[sourceCode][sinkCode] === "number"
    ) {
      matrix[sourceCode][sinkCode] = round(strength);
    }
  });

  return matrix;
}

function getSinkTotals(matrix) {
  return Object.fromEntries(
    SINKS.map((sink) => [
      sink,
      sum(SOURCES.map((source) => matrix[source][sink]))
    ])
  );
}

function getSourceTotals(matrix) {
  return Object.fromEntries(
    SOURCES.map((source) => [
      source,
      sum(SINKS.map((sink) => matrix[source][sink]))
    ])
  );
}

function sortObjectEntries(obj) {
  return Object.entries(obj).sort((a, b) => b[1] - a[1]);
}

function getAxisTotals(sinkTotals, sourceTotals) {
  return {
    recognition: sum([sinkTotals.Gi, sinkTotals.Ge]),
    construction: sum([sinkTotals.Ci, sinkTotals.Ce]),
    internalSink: sum(INTERNAL_SINKS.map((sink) => sinkTotals[sink])),
    externalSink: sum(EXTERNAL_SINKS.map((sink) => sinkTotals[sink])),
    abstraction: sum(ABSTRACTION_SOURCES.map((source) => sourceTotals[source])),
    representation: sum(
      REPRESENTATION_SOURCES.map((source) => sourceTotals[source])
    ),
    internalSource: sum([sourceTotals.Ai, sourceTotals.Ri]),
    externalSource: sum([sourceTotals.Ae, sourceTotals.Re])
  };
}

function getBlockStrengths(matrix) {
  return {
    abstraction_construction: sum([
      matrix.Ai.Ci,
      matrix.Ai.Ce,
      matrix.Ae.Ci,
      matrix.Ae.Ce
    ]),
    abstraction_recognition: sum([
      matrix.Ai.Gi,
      matrix.Ai.Ge,
      matrix.Ae.Gi,
      matrix.Ae.Ge
    ]),
    representation_construction: sum([
      matrix.Ri.Ci,
      matrix.Ri.Ce,
      matrix.Re.Ci,
      matrix.Re.Ce
    ]),
    representation_recognition: sum([
      matrix.Ri.Gi,
      matrix.Ri.Ge,
      matrix.Re.Gi,
      matrix.Re.Ge
    ])
  };
}

function resolveAxis(aValue, bValue, aName, bName) {
  const total = aValue + bValue;
  if (total === 0) return "none";

  const ratio = Math.abs(aValue - bValue) / total;

  if (ratio < 0.12) return "balanced";
  return aValue > bValue ? aName : bName;
}

function getSinkConvergence(matrix, sinkTotals) {
  return SINKS.map((sink) => {
    const sources = SOURCES.map((source) => ({
      source,
      strength: round(matrix[source][sink])
    }))
      .filter((item) => item.strength > 0)
      .sort((a, b) => b.strength - a.strength);

    const effectiveSources = sources.filter(
      (item) => item.strength >= MEDIUM_PATH_THRESHOLD
    );
    const strongSources = sources.filter(
      (item) => item.strength >= STRONG_PATH_THRESHOLD
    );

    return {
      sink,
      total: round(sinkTotals[sink]),
      sources,
      effectiveSources,
      strongSources,
      effectiveCount: effectiveSources.length,
      strongCount: strongSources.length
    };
  }).sort((a, b) => b.total - a.total);
}

function getSourceFanOut(matrix, sourceTotals) {
  return SOURCES.map((source) => {
    const sinks = SINKS.map((sink) => ({
      sink,
      strength: round(matrix[source][sink])
    }))
      .filter((item) => item.strength > 0)
      .sort((a, b) => b.strength - a.strength);

    const effectiveSinks = sinks.filter(
      (item) => item.strength >= MEDIUM_PATH_THRESHOLD
    );
    const strongSinks = sinks.filter(
      (item) => item.strength >= STRONG_PATH_THRESHOLD
    );

    return {
      source,
      total: round(sourceTotals[source]),
      sinks,
      effectiveSinks,
      strongSinks,
      effectiveCount: effectiveSinks.length,
      strongCount: strongSinks.length
    };
  }).sort((a, b) => b.total - a.total);
}

function getModuleProfiles(matrix) {
  return Object.entries(MODULE_DEFS).reduce((acc, [moduleName, def]) => {
    const paths = [];

    def.sources.forEach((source) => {
      def.sinks.forEach((sink) => {
        paths.push({
          source,
          sink,
          strength: round(matrix[source][sink])
        });
      });
    });

    const strengths = paths.map((item) => item.strength);
    const totalStrength = sum(strengths);
    const averageStrength = round(totalStrength / paths.length);
    const maxStrength = round(Math.max(...strengths));
    const minStrength = round(Math.min(...strengths));

    const activeCount = strengths.filter(
      (value) => value >= MEDIUM_PATH_THRESHOLD
    ).length;
    const strongCount = strengths.filter(
      (value) => value >= STRONG_PATH_THRESHOLD
    ).length;

    const density = round(activeCount / paths.length);
    const strongDensity = round(strongCount / paths.length);

    const moduleAsymmetry =
      maxStrength === 0 ? 0 : round((maxStrength - minStrength) / maxStrength);
    const balance = round(1 - moduleAsymmetry);

    const closureStrength = round(
      density * 0.5 + strongDensity * 0.3 + balance * 0.2
    );

    const completeness = round((density + balance + closureStrength) / 3);

    const score = round(
      totalStrength * 0.62 +
        averageStrength * 0.12 +
        closureStrength * 1.2 +
        balance * 0.6
    );

    acc[moduleName] = {
      name: moduleName,
      sources: def.sources,
      sinks: def.sinks,
      paths,
      totalStrength,
      averageStrength,
      maxStrength,
      minStrength,
      activeCount,
      strongCount,
      density,
      strongDensity,
      moduleAsymmetry,
      balance,
      closureStrength,
      completeness,
      score
    };

    return acc;
  }, {});
}

function sortModuleProfiles(moduleProfiles) {
  return Object.values(moduleProfiles).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.totalStrength !== a.totalStrength) return b.totalStrength - a.totalStrength;
    return b.completeness - a.completeness;
  });
}

function getPrimaryAndSecondaryModules(moduleProfiles) {
  const sorted = sortModuleProfiles(moduleProfiles);

  return {
    primaryModule: sorted[0] || null,
    secondaryModule: sorted[1] || null
  };
}

function getModuleDominance(primaryModule, secondaryModule) {
  if (!primaryModule) {
    return {
      dominanceRatio: 0,
      dominanceType: "none"
    };
  }

  if (!secondaryModule || secondaryModule.score === 0) {
    return {
      dominanceRatio: 999,
      dominanceType: "single_module_monopoly"
    };
  }

  const dominanceRatio = round(primaryModule.score / secondaryModule.score);

  let dominanceType = "balanced_dual";

  if (dominanceRatio >= 1.9) {
    dominanceType = "single_module_lock_in";
  } else if (dominanceRatio >= 1.45) {
    dominanceType = "primary_dominant";
  } else {
    dominanceType = "dual_track_competition";
  }

  return {
    dominanceRatio,
    dominanceType
  };
}

function moduleSourceFamily(moduleName) {
  if (!moduleName) return null;
  return moduleName.startsWith("abstraction")
    ? "abstraction"
    : "representation";
}

function moduleSinkFamily(moduleName) {
  if (!moduleName) return null;
  return moduleName.endsWith("recognition")
    ? "recognition"
    : "construction";
}

function getCompensationType(moduleName, primaryModuleName) {
  const sameSourceFamily =
    moduleSourceFamily(moduleName) === moduleSourceFamily(primaryModuleName);
  const sameSinkFamily =
    moduleSinkFamily(moduleName) === moduleSinkFamily(primaryModuleName);

  if (sameSourceFamily && !sameSinkFamily) {
    return "same_source_shift_sink";
  }

  if (!sameSourceFamily && sameSinkFamily) {
    return "same_sink_shift_source";
  }

  if (!sameSourceFamily && !sameSinkFamily) {
    return "cross_module_reroute";
  }

  return "same_family_reinforcement";
}

function getCompensationCandidates(moduleProfiles, primaryModule) {
  if (!primaryModule) return [];

  return Object.values(moduleProfiles)
    .filter((module) => module.name !== primaryModule.name)
    .map((module) => {
      const sameSourceFamily =
        moduleSourceFamily(module.name) ===
        moduleSourceFamily(primaryModule.name);
      const sameSinkFamily =
        moduleSinkFamily(module.name) ===
        moduleSinkFamily(primaryModule.name);

      const sourceShiftBonus = sameSourceFamily ? 0.8 : 0.5;
      const sinkShiftBonus = sameSinkFamily ? 0.8 : 1.1;

      const handoffScore = round(
        module.score +
          module.closureStrength * 0.9 +
          sourceShiftBonus +
          sinkShiftBonus
      );

      return {
        ...module,
        sameSourceFamily,
        sameSinkFamily,
        compensationType: getCompensationType(module.name, primaryModule.name),
        handoffScore
      };
    })
    .sort((a, b) => b.handoffScore - a.handoffScore);
}

function getCollapseProfile(reverseSequence = [], moduleProfiles = {}, primaryModule = null) {
  const entry = reverseSequence[0] || null;
  const spread = reverseSequence.slice(1, 3);
  const terminal = reverseSequence[3] || null;

  const moduleList = Object.values(moduleProfiles);

  const entryModules = moduleList
    .map((module) => {
      const localEntryScore = sum(
        module.paths
          .filter((item) => item.source === entry)
          .map((item) => item.strength)
      );

      return {
        name: module.name,
        localEntryScore,
        score: module.score
      };
    })
    .filter((item) => item.localEntryScore >= MEDIUM_PATH_THRESHOLD)
    .sort((a, b) => {
      if (b.localEntryScore !== a.localEntryScore) {
        return b.localEntryScore - a.localEntryScore;
      }
      return b.score - a.score;
    })
    .map((item) => item.name);

  const spreadModules = moduleList
    .map((module) => {
      const localSpreadScore = sum(
        module.paths
          .filter(
            (item) =>
              spread.includes(item.source) &&
              item.strength >= MEDIUM_PATH_THRESHOLD
          )
          .map((item) => item.strength)
      );

      return {
        name: module.name,
        localSpreadScore,
        score: module.score
      };
    })
    .filter((item) => item.localSpreadScore >= MEDIUM_PATH_THRESHOLD)
    .sort((a, b) => {
      if (b.localSpreadScore !== a.localSpreadScore) {
        return b.localSpreadScore - a.localSpreadScore;
      }
      return b.score - a.score;
    })
    .slice(0, 2)
    .map((item) => item.name);

  return {
    entry,
    spread,
    terminal,
    rawSequence: reverseSequence,
    entryModule: entryModules[0] || null,
    entryModules,
    spreadModules,
    hitsPrimaryModule:
      !!primaryModule && entryModules.includes(primaryModule.name)
  };
}

function getFrictionPoints({
  axisTotals,
  sinkTotals,
  sourceTotals,
  primaryModule,
  secondaryModule,
  moduleDominance,
  sourceFanOut,
  sinkConvergence,
  collapseProfile,
  compensationModule
}) {
  const frictionPoints = [];

  const recognitionConstructionGap = Math.abs(
    axisTotals.recognition - axisTotals.construction
  );
  const internalExternalSinkGap = Math.abs(
    axisTotals.internalSink - axisTotals.externalSink
  );
  const abstractionRepresentationGap = Math.abs(
    axisTotals.abstraction - axisTotals.representation
  );

  if (recognitionConstructionGap <= 1.2) {
    frictionPoints.push("recognition_construction_dual_pull");
  }

  if (internalExternalSinkGap <= 1.2) {
    frictionPoints.push("internal_external_sink_switching");
  }

  if (abstractionRepresentationGap <= 1.2) {
    frictionPoints.push("abstraction_representation_dual_pull");
  }

  if (
    primaryModule &&
    secondaryModule &&
    primaryModule.score > 0 &&
    secondaryModule.score / primaryModule.score >= 0.82
  ) {
    frictionPoints.push("dual_module_competition");
  }

  if (primaryModule && primaryModule.closureStrength < 0.65) {
    frictionPoints.push("weak_module_closure");
  }

  if (primaryModule && primaryModule.moduleAsymmetry > 0.45) {
    frictionPoints.push("asymmetric_primary_module");
  }

  if (moduleDominance?.dominanceType === "single_module_lock_in") {
    frictionPoints.push("single_module_lock_in");
  }

  if (moduleDominance?.dominanceType === "dual_track_competition") {
    frictionPoints.push("dual_track_competition");
  }

  const topSource = sourceFanOut[0];
  const secondSource = sourceFanOut[1];
  if (
    topSource &&
    secondSource &&
    topSource.effectiveCount >= 3 &&
    topSource.strongCount >= 2 &&
    topSource.total / secondSource.total >= 1.35
  ) {
    frictionPoints.push("source_overextension");
  }

  const topSink = sinkConvergence[0];
  const secondSink = sinkConvergence[1];
  if (
    topSink &&
    secondSink &&
    topSink.effectiveCount >= 3 &&
    topSink.strongCount >= 2 &&
    topSink.total / secondSink.total >= 1.35
  ) {
    frictionPoints.push("sink_overconvergence");
  }

  const sortedSinkTotals = sortObjectEntries(sinkTotals);
  if (
    sortedSinkTotals[0] &&
    sortedSinkTotals[1] &&
    Math.abs(sortedSinkTotals[0][1] - sortedSinkTotals[1][1]) <= 0.8
  ) {
    frictionPoints.push("dual_sink_pressure");
  }

  const sortedSourceTotals = sortObjectEntries(sourceTotals);
  if (
    sortedSourceTotals[0] &&
    sortedSourceTotals[1] &&
    Math.abs(sortedSourceTotals[0][1] - sortedSourceTotals[1][1]) <= 0.8
  ) {
    frictionPoints.push("dual_source_pressure");
  }

  if (collapseProfile.entryModule && primaryModule) {
    if (collapseProfile.entryModule !== primaryModule.name) {
      frictionPoints.push("collapse_entry_outside_primary_module");
    }
  }

  if (
    compensationModule &&
    compensationModule.closureStrength < 0.55
  ) {
    frictionPoints.push("fragile_compensation_route");
  }

  if (
    compensationModule &&
    compensationModule.compensationType === "cross_module_reroute"
  ) {
    frictionPoints.push("high_switch_cost_compensation");
  }

  return uniqueArray(frictionPoints);
}

function analyzeSingleSection(sectionName, sectionResult) {
  const matrix = buildMatrix(sectionResult.pathways);
  const sinkTotals = getSinkTotals(matrix);
  const sourceTotals = getSourceTotals(matrix);
  const axisTotals = getAxisTotals(sinkTotals, sourceTotals);
  const blockStrengths = getBlockStrengths(matrix);
  const sinkConvergence = getSinkConvergence(matrix, sinkTotals);
  const sourceFanOut = getSourceFanOut(matrix, sourceTotals);
  const moduleProfiles = getModuleProfiles(matrix);

  const { primaryModule, secondaryModule } =
    getPrimaryAndSecondaryModules(moduleProfiles);

  const moduleDominance = getModuleDominance(
    primaryModule,
    secondaryModule
  );

  const compensationCandidates = getCompensationCandidates(
    moduleProfiles,
    primaryModule
  );

  const compensationModule =
    compensationCandidates[0] || secondaryModule || null;

  const collapseProfile = getCollapseProfile(
    sectionResult.reverseSequence,
    moduleProfiles,
    primaryModule
  );

  const sinkAxis = resolveAxis(
    axisTotals.recognition,
    axisTotals.construction,
    "recognition",
    "construction"
  );

  const sourceAxis = resolveAxis(
    axisTotals.representation,
    axisTotals.abstraction,
    "representation",
    "abstraction"
  );

  const sinkOrientation = resolveAxis(
    axisTotals.internalSink,
    axisTotals.externalSink,
    "internal",
    "external"
  );

  const sourceOrientation = resolveAxis(
    axisTotals.internalSource,
    axisTotals.externalSource,
    "internal",
    "external"
  );

  const topSinks = sortObjectEntries(sinkTotals)
    .slice(0, 2)
    .map(([code]) => code);

  const topSources = sortObjectEntries(sourceTotals)
    .slice(0, 2)
    .map(([code]) => code);

  const frictionPoints = getFrictionPoints({
    axisTotals,
    sinkTotals,
    sourceTotals,
    primaryModule,
    secondaryModule,
    moduleDominance,
    sourceFanOut,
    sinkConvergence,
    collapseProfile,
    compensationModule
  });

  return {
    sectionName,
    matrix,
    sinkTotals,
    sourceTotals,
    axisTotals,
    blockStrengths,
    moduleProfiles,
    sinkConvergence,
    sourceFanOut,
    primaryModule,
    secondaryModule,
    moduleDominance,
    compensationCandidates,
    compensationModule,
    collapseProfile,
    sinkAxis,
    sourceAxis,
    sinkOrientation,
    sourceOrientation,
    topSinks,
    topSources,
    frictionPoints
  };
}

function compareAnalyses(operatingAnalysis, valuingAnalysis) {
  let conflictScore = 0;
  let consistencyScore = 0;

  const alignments = [];
  const mismatches = [];

  if (
    operatingAnalysis.primaryModule?.name === valuingAnalysis.primaryModule?.name
  ) {
    alignments.push("same_primary_module");
    consistencyScore += 2;
  } else {
    mismatches.push("primary_module_mismatch");
    conflictScore += 2;
  }

  if (
    operatingAnalysis.secondaryModule?.name ===
    valuingAnalysis.secondaryModule?.name
  ) {
    alignments.push("same_secondary_module");
    consistencyScore += 1;
  } else {
    mismatches.push("secondary_module_mismatch");
    conflictScore += 1;
  }

  if (operatingAnalysis.sinkAxis === valuingAnalysis.sinkAxis) {
    alignments.push("same_sink_axis");
    consistencyScore += 2;
  } else {
    mismatches.push("sink_axis_mismatch");
    conflictScore += 2;
  }

  if (operatingAnalysis.sourceAxis === valuingAnalysis.sourceAxis) {
    alignments.push("same_source_axis");
    consistencyScore += 1;
  } else {
    mismatches.push("source_axis_mismatch");
    conflictScore += 1;
  }

  if (operatingAnalysis.sinkOrientation === valuingAnalysis.sinkOrientation) {
    alignments.push("same_sink_orientation");
    consistencyScore += 1;
  } else {
    mismatches.push("sink_orientation_mismatch");
    conflictScore += 1;
  }

  if (operatingAnalysis.sourceOrientation === valuingAnalysis.sourceOrientation) {
    alignments.push("same_source_orientation");
    consistencyScore += 1;
  } else {
    mismatches.push("source_orientation_mismatch");
    conflictScore += 1;
  }

  if (
    operatingAnalysis.collapseProfile.entryModule ===
    valuingAnalysis.collapseProfile.entryModule
  ) {
    alignments.push("same_collapse_entry_module");
    consistencyScore += 1;
  } else {
    mismatches.push("collapse_entry_module_mismatch");
    conflictScore += 1;
  }

  const conflictLevel =
    conflictScore >= 6 ? "high" : conflictScore >= 3 ? "medium" : "low";

  const consistencyLevel =
    consistencyScore >= 6
      ? "high"
      : consistencyScore >= 3
      ? "medium"
      : "low";

  let mismatchType = "mixed";

  if (
    operatingAnalysis.sinkAxis === "recognition" &&
    valuingAnalysis.sinkAxis === "construction"
  ) {
    mismatchType = "recognition_vs_construction";
  } else if (
    operatingAnalysis.sinkOrientation === "external" &&
    valuingAnalysis.sinkOrientation === "internal"
  ) {
    mismatchType = "external_vs_internal";
  } else if (
    operatingAnalysis.sourceAxis === "abstraction" &&
    valuingAnalysis.sourceAxis === "representation"
  ) {
    mismatchType = "abstraction_vs_representation";
  } else if (conflictLevel === "low") {
    mismatchType = "low_conflict_alignment";
  }

  return {
    alignments,
    mismatches,
    conflictLevel,
    consistencyLevel,
    mismatchType,
    operatingPrimaryModule: operatingAnalysis.primaryModule,
    valuingPrimaryModule: valuingAnalysis.primaryModule,
    operatingSecondaryModule: operatingAnalysis.secondaryModule,
    valuingSecondaryModule: valuingAnalysis.secondaryModule,
    operatingTopSinks: operatingAnalysis.topSinks,
    valuingTopSinks: valuingAnalysis.topSinks,
    operatingTopSources: operatingAnalysis.topSources,
    valuingTopSources: valuingAnalysis.topSources,
    reverseRelation:
      operatingAnalysis.collapseProfile.entryModule ===
      valuingAnalysis.collapseProfile.entryModule
        ? "same_entry_module"
        : "different_entry_module"
  };
}

function buildAdviceAnalysis(
  operatingAnalysis,
  valuingAnalysis,
  comparisonAnalysis
) {
  const mergedFocus = [
    ...comparisonAnalysis.mismatches,
    ...operatingAnalysis.frictionPoints,
    ...valuingAnalysis.frictionPoints
  ];

  const dedupedFocus = uniqueArray(mergedFocus);

  return {
    dailyMaintenance: {
      targetModule: operatingAnalysis.primaryModule?.name || null,
      targetSinks: operatingAnalysis.topSinks,
      targetSources: operatingAnalysis.topSources,
      closureStrength: operatingAnalysis.primaryModule?.closureStrength || 0,
      dominanceType: operatingAnalysis.moduleDominance?.dominanceType || null,
      reason: "protect_operating_primary_module"
    },
    frictionReduction: {
      mismatchType: comparisonAnalysis.mismatchType,
      focus: dedupedFocus,
      reason: "reduce_operating_valuing_switch_cost"
    },
    collapsePrevention: {
      entry: operatingAnalysis.collapseProfile.entry,
      entryModule: operatingAnalysis.collapseProfile.entryModule,
      spread: operatingAnalysis.collapseProfile.spread,
      spreadModules: operatingAnalysis.collapseProfile.spreadModules,
      reason: "detect_early_destabilization"
    },
    compensationCorrection: {
      targetModule: operatingAnalysis.compensationModule?.name || null,
      compensationType:
        operatingAnalysis.compensationModule?.compensationType || null,
      candidateModules: operatingAnalysis.compensationCandidates
        .slice(0, 3)
        .map((item) => ({
          name: item.name,
          compensationType: item.compensationType
        })),
      reason: "avoid_overcompensation"
    },
    longTermAdjustment: {
      protectedModule: valuingAnalysis.primaryModule?.name || null,
      protectedSinks: valuingAnalysis.topSinks,
      protectedSources: valuingAnalysis.topSources,
      closureStrength: valuingAnalysis.primaryModule?.closureStrength || 0,
      dominanceType: valuingAnalysis.moduleDominance?.dominanceType || null,
      reason: "create_environment_for_valuing_core"
    }
  };
}

export function buildFullStructureAnalysis({
  operatingResult,
  valuingResult
}) {
  const operatingAnalysis = analyzeSingleSection("operating", operatingResult);
  const valuingAnalysis = analyzeSingleSection("valuing", valuingResult);
  const comparisonAnalysis = compareAnalyses(
    operatingAnalysis,
    valuingAnalysis
  );
  const adviceAnalysis = buildAdviceAnalysis(
    operatingAnalysis,
    valuingAnalysis,
    comparisonAnalysis
  );

  return {
    operatingAnalysis,
    valuingAnalysis,
    comparisonAnalysis,
    adviceAnalysis
  };
}