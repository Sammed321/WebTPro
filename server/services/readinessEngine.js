export const PROFICIENCY_WEIGHTS = {
  'Not Started': 0,
  'Currently Learning': 0.35,
  Familiar: 0.65,
  Proficient: 1,
};

export function getReadinessLevel(score) {
  if (score <= 25) return 'Just Getting Started';
  if (score <= 50) return 'Building Foundations';
  if (score <= 70) return 'Developing Skills';
  if (score <= 85) return 'Almost Internship Ready';
  return 'Strongly Prepared';
}

export function computeReadiness(skills, userSkillMap = {}) {
  let weightedSum = 0;
  let totalWeight = 0;
  let completedCount = 0;
  let learningCount = 0;
  let familiarCount = 0;
  let notStartedCount = 0;
  let remainingHours = 0;

  const categoryAccumulator = new Map();
  const criticalMissingSkills = [];
  const enrichedSkills = [];

  for (const sk of skills) {
    const status = userSkillMap[sk.id] || 'Not Started';
    const proficiencyFactor = PROFICIENCY_WEIGHTS[status] ?? 0;
    const weight = Number(sk.importanceWeight ?? sk.importance_weight ?? 1);
    const estHours = Number(sk.estimatedHours ?? sk.estimated_hours ?? 10);

    weightedSum += weight * proficiencyFactor;
    totalWeight += weight;
    remainingHours += Math.round(estHours * (1 - proficiencyFactor));

    if (status === 'Proficient') completedCount += 1;
    else if (status === 'Familiar') familiarCount += 1;
    else if (status === 'Currently Learning') learningCount += 1;
    else notStartedCount += 1;

    const importanceLevel = sk.importanceLevel ?? sk.importance_level;
    if (importanceLevel === 'Essential' && status !== 'Proficient') {
      criticalMissingSkills.push({
        id: sk.id,
        skillName: sk.skillName ?? sk.skill_name,
        category: sk.category,
        status,
        importanceLevel,
        importanceWeight: weight,
        proficiencyLevel: sk.proficiencyLevel ?? sk.proficiency_level,
        estimatedHours: estHours,
        resourceUrl: sk.resourceUrl ?? sk.resource_url,
        resourceLabel: sk.resourceLabel ?? sk.resource_label,
      });
    }

    if (!categoryAccumulator.has(sk.category)) {
      categoryAccumulator.set(sk.category, {
        category: sk.category,
        weightedSum: 0,
        totalWeight: 0,
        totalSkills: 0,
        proficientSkills: 0,
      });
    }
    const cat = categoryAccumulator.get(sk.category);
    cat.weightedSum += weight * proficiencyFactor;
    cat.totalWeight += weight;
    cat.totalSkills += 1;
    if (status === 'Proficient') cat.proficientSkills += 1;

    enrichedSkills.push({
      id: sk.id,
      roleId: sk.roleId ?? sk.role_id,
      skillName: sk.skillName ?? sk.skill_name,
      category: sk.category,
      description: sk.description,
      importanceLevel,
      importanceWeight: weight,
      proficiencyLevel: sk.proficiencyLevel ?? sk.proficiency_level,
      estimatedHours: estHours,
      resourceUrl: sk.resourceUrl ?? sk.resource_url,
      resourceLabel: sk.resourceLabel ?? sk.resource_label,
      sequenceOrder: sk.sequenceOrder ?? sk.sequence_order,
      status,
      proficiencyPercent: Math.round(proficiencyFactor * 100),
    });
  }

  const overallScore = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;

  const categories = Array.from(categoryAccumulator.values()).map((c) => ({
    category: c.category,
    score: c.totalWeight > 0 ? Math.round((c.weightedSum / c.totalWeight) * 100) : 0,
    totalSkills: c.totalSkills,
    proficientSkills: c.proficientSkills,
  }));

  const sortedCategories = [...categories].sort((a, b) => b.score - a.score);
  const strongestCategory = sortedCategories[0] || null;
  const weakestCategory = sortedCategories[sortedCategories.length - 1] || null;

  return {
    overallScore,
    readinessLevel: getReadinessLevel(overallScore),
    disclaimer:
      'Indicative learning-progress metric calculated from your weighted self-assessed skills. It guides what to study next and does not guarantee an internship or measure formal professional competence.',
    formulaBreakdown: {
      weightedEarned: Number(weightedSum.toFixed(2)),
      totalWeight,
    },
    counts: {
      total: skills.length,
      proficient: completedCount,
      familiar: familiarCount,
      learning: learningCount,
      notStarted: notStartedCount,
      remaining: skills.length - completedCount,
    },
    remainingHours,
    categories,
    strongestCategory,
    weakestCategory,
    criticalMissingSkills: criticalMissingSkills.sort((a, b) => {
      const pa = PROFICIENCY_WEIGHTS[a.status] ?? 0;
      const pb = PROFICIENCY_WEIGHTS[b.status] ?? 0;
      return pa - pb || a.estimatedHours - b.estimatedHours;
    }),
    skills: enrichedSkills,
  };
}
