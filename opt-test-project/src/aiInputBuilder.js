function pickModule(module) {
  if (!module) return null;

  return {
    name: module.name,
    closureStrength: module.closureStrength,
    dominanceScore: module.score,
    moduleAsymmetry: module.moduleAsymmetry
  };
}

export function buildAiInput(fullStructureAnalysis) {
  const {
    operatingAnalysis,
    valuingAnalysis,
    comparisonAnalysis,
    adviceAnalysis
  } = fullStructureAnalysis;

  return {
    operating: {
      primaryModule: pickModule(operatingAnalysis.primaryModule),
      secondaryModule: pickModule(operatingAnalysis.secondaryModule),
      dominanceType: operatingAnalysis.moduleDominance?.dominanceType || null,
      sinkAxis: operatingAnalysis.sinkAxis,
      sourceAxis: operatingAnalysis.sourceAxis,
      sinkOrientation: operatingAnalysis.sinkOrientation,
      sourceOrientation: operatingAnalysis.sourceOrientation,
      frictionPoints: operatingAnalysis.frictionPoints,
      collapseProfile: {
        entry: operatingAnalysis.collapseProfile.entry,
        entryModule: operatingAnalysis.collapseProfile.entryModule,
        spreadModules: operatingAnalysis.collapseProfile.spreadModules
      },
      compensationModule: operatingAnalysis.compensationModule
        ? {
            name: operatingAnalysis.compensationModule.name,
            compensationType:
              operatingAnalysis.compensationModule.compensationType
          }
        : null
    },
    valuing: {
      primaryModule: pickModule(valuingAnalysis.primaryModule),
      secondaryModule: pickModule(valuingAnalysis.secondaryModule),
      dominanceType: valuingAnalysis.moduleDominance?.dominanceType || null,
      sinkAxis: valuingAnalysis.sinkAxis,
      sourceAxis: valuingAnalysis.sourceAxis,
      sinkOrientation: valuingAnalysis.sinkOrientation,
      sourceOrientation: valuingAnalysis.sourceOrientation,
      frictionPoints: valuingAnalysis.frictionPoints,
      collapseProfile: {
        entry: valuingAnalysis.collapseProfile.entry,
        entryModule: valuingAnalysis.collapseProfile.entryModule,
        spreadModules: valuingAnalysis.collapseProfile.spreadModules
      }
    },
    comparison: {
      conflictLevel: comparisonAnalysis.conflictLevel,
      consistencyLevel: comparisonAnalysis.consistencyLevel,
      mismatchType: comparisonAnalysis.mismatchType,
      alignments: comparisonAnalysis.alignments,
      mismatches: comparisonAnalysis.mismatches,
      reverseRelation: comparisonAnalysis.reverseRelation
    },
    advice: adviceAnalysis
  };
}