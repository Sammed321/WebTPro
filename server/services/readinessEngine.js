export const PROFICIENCY_WEIGHTS = {
  'Not Started': 0,
  'Currently Learning': 0.35,
  Familiar: 0.65,
  Proficient: 1,
};

export const EVIDENCE_MULTIPLIERS = {
  self_reported: 0.65,
  assessment_verified: 0.85,
  project_demonstrated: 1.0,
};

export function getReadinessLevel(score) {
  if (score <= 25) return 'Just Getting Started';
  if (score <= 50) return 'Building Foundations';
  if (score <= 70) return 'Developing Skills';
  if (score <= 85) return 'Almost Internship Ready';
  return 'Strongly Prepared';
}

export function computeReadiness(skills, userSkillMap = {}, userEvidenceMap = {}) {
  let rawWeightedSum = 0;
  let verifiedWeightedSum = 0;
  let totalWeight = 0;
  let completedCount = 0;
  let familiarCount = 0;
  let learningCount = 0;
  let notStartedCount = 0;
  let remainingHours = 0;
  let selfReportedCount = 0;
  let assessmentVerifiedCount = 0;
  let projectDemonstratedCount = 0;

  let selfReportedWeighted = 0;
  let assessmentVerifiedWeighted = 0;
  let projectDemonstratedWeighted = 0;

  const categoryAccumulator = new Map();
  const criticalMissingSkills = [];
  const enrichedSkills = [];
  const drivers = [];

  for (const sk of skills) {
    const status = userSkillMap[sk.id] || 'Not Started';
    const evidence = userEvidenceMap[sk.id] || {
      validationTier: 'self_reported',
      quizScore: null,
      practicalDone: false,
      miniProjectDone: false,
      evidenceNote: '',
      evidenceUrl: '',
    };

    const tier = EVIDENCE_MULTIPLIERS[evidence.validationTier] ? evidence.validationTier : 'self_reported';
    const proficiencyFactor = PROFICIENCY_WEIGHTS[status] ?? 0;
    const evidenceMultiplier = status === 'Not Started' ? 0 : EVIDENCE_MULTIPLIERS[tier];
    const effectiveFactor = proficiencyFactor * evidenceMultiplier;

    const weight = Number(sk.importanceWeight ?? sk.importance_weight ?? 1);
    const estHours = Number(sk.estimatedHours ?? sk.estimated_hours ?? 10);

    const rawEarned = weight * proficiencyFactor;
    const effectiveEarned = weight * effectiveFactor;
    const maxPossible = weight;

    rawWeightedSum += rawEarned;
    verifiedWeightedSum += effectiveEarned;
    totalWeight += maxPossible;
    remainingHours += Math.round(estHours * (1 - effectiveFactor));

    if (status === 'Proficient') completedCount += 1;
    else if (status === 'Familiar') familiarCount += 1;
    else if (status === 'Currently Learning') learningCount += 1;
    else notStartedCount += 1;

    if (status !== 'Not Started') {
      if (tier === 'project_demonstrated') {
        projectDemonstratedCount += 1;
        projectDemonstratedWeighted += effectiveEarned;
      } else if (tier === 'assessment_verified') {
        assessmentVerifiedCount += 1;
        assessmentVerifiedWeighted += effectiveEarned;
      } else {
        selfReportedCount += 1;
        selfReportedWeighted += effectiveEarned;
      }
    }

    const importanceLevel = sk.importanceLevel ?? sk.importance_level;
    const skillName = sk.skillName ?? sk.skill_name;

    if (importanceLevel === 'Essential' && (status !== 'Proficient' || tier === 'self_reported')) {
      criticalMissingSkills.push({
        id: sk.id,
        skillName,
        category: sk.category,
        status,
        validationTier: tier,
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
        rawWeightedSum: 0,
        verifiedWeightedSum: 0,
        totalWeight: 0,
        totalSkills: 0,
        proficientSkills: 0,
        verifiedSkills: 0,
      });
    }
    const cat = categoryAccumulator.get(sk.category);
    cat.rawWeightedSum += rawEarned;
    cat.verifiedWeightedSum += effectiveEarned;
    cat.totalWeight += maxPossible;
    cat.totalSkills += 1;
    if (status === 'Proficient') cat.proficientSkills += 1;
    if (tier !== 'self_reported' && status !== 'Not Started') cat.verifiedSkills += 1;

    drivers.push({
      skillId: sk.id,
      skillName,
      category: sk.category,
      status,
      validationTier: tier,
      importanceLevel,
      importanceWeight: weight,
      earnedPoints: Number(effectiveEarned.toFixed(2)),
      maxPoints: weight,
      unclaimedPoints: Number((weight - effectiveEarned).toFixed(2)),
      verificationDiscount: Number((rawEarned - effectiveEarned).toFixed(2)),
    });

    enrichedSkills.push({
      id: sk.id,
      roleId: sk.roleId ?? sk.role_id,
      skillName,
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
      effectivePercent: Math.round(effectiveFactor * 100),
      validationTier: tier,
      quizScore: evidence.quizScore,
      practicalDone: Boolean(evidence.practicalDone),
      miniProjectDone: Boolean(evidence.miniProjectDone),
      evidenceNote: evidence.evidenceNote || '',
      evidenceUrl: evidence.evidenceUrl || '',
    });
  }

  const overallScore = totalWeight > 0 ? Math.round((verifiedWeightedSum / totalWeight) * 100) : 0;
  const selfAssessedScore = totalWeight > 0 ? Math.round((rawWeightedSum / totalWeight) * 100) : 0;
  const touchedCount = completedCount + familiarCount + learningCount;
  const verifiedTotalCount = assessmentVerifiedCount + projectDemonstratedCount;
  const evidenceCoveragePercent =
    touchedCount > 0 ? Math.round((verifiedTotalCount / touchedCount) * 100) : 0;

  const categories = Array.from(categoryAccumulator.values()).map((c) => ({
    category: c.category,
    score: c.totalWeight > 0 ? Math.round((c.verifiedWeightedSum / c.totalWeight) * 100) : 0,
    selfAssessedScore: c.totalWeight > 0 ? Math.round((c.rawWeightedSum / c.totalWeight) * 100) : 0,
    totalSkills: c.totalSkills,
    proficientSkills: c.proficientSkills,
    verifiedSkills: c.verifiedSkills,
  }));

  const sortedCategories = [...categories].sort((a, b) => b.score - a.score);
  const strongestCategory = sortedCategories[0] || null;
  const weakestCategory = sortedCategories[sortedCategories.length - 1] || null;

  const topDrivers = [...drivers]
    .filter((d) => d.earnedPoints > 0)
    .sort((a, b) => b.earnedPoints - a.earnedPoints)
    .slice(0, 5);

  const biggestGaps = [...drivers]
    .filter((d) => d.unclaimedPoints > 0)
    .sort((a, b) => b.unclaimedPoints - a.unclaimedPoints || b.importanceWeight - a.importanceWeight)
    .slice(0, 3);

  const biggestGap = biggestGaps[0] || null;
  const unverifiedClaimCount = drivers.filter(
    (d) => (d.status === 'Proficient' || d.status === 'Familiar') && d.validationTier === 'self_reported'
  ).length;

  const explanations = [];
  if (touchedCount === 0) {
    explanations.push('Your readiness is 0% because no skills have been assessed or verified yet.');
  } else {
    explanations.push(
      `Your evidence-adjusted readiness is ${overallScore}% (raw self-assessment: ${selfAssessedScore}%), with ${verifiedTotalCount} of ${touchedCount} active skills verified via quizzes or projects.`
    );
  }
  if (unverifiedClaimCount > 0) {
    explanations.push(
      `Your score is capped on ${unverifiedClaimCount} self-reported skill(s) (65% confidence multiplier) until verified through a knowledge check (85%) or project demonstration (100%).`
    );
  }
  if (biggestGap) {
    explanations.push(
      `Your biggest gap is ${biggestGap.skillName} (${biggestGap.importanceLevel}, ${biggestGap.unclaimedPoints} weighted points remaining).`
    );
  }

  return {
    overallScore,
    selfAssessedScore,
    evidenceCoveragePercent,
    readinessLevel: getReadinessLevel(overallScore),
    disclaimer:
      'Evidence-adjusted readiness score: self-reported skills earn up to 65% credit, quiz-verified skills earn 85%, and project-demonstrated skills earn 100%. It guides learning priorities and does not guarantee internship placement.',
    formulaBreakdown: {
      weightedEarned: Number(verifiedWeightedSum.toFixed(2)),
      rawWeightedEarned: Number(rawWeightedSum.toFixed(2)),
      totalWeight,
      selfReportedWeighted: Number(selfReportedWeighted.toFixed(2)),
      assessmentVerifiedWeighted: Number(assessmentVerifiedWeighted.toFixed(2)),
      projectDemonstratedWeighted: Number(projectDemonstratedWeighted.toFixed(2)),
      multipliers: EVIDENCE_MULTIPLIERS,
    },
    explanations,
    topDrivers,
    biggestGap,
    biggestGaps,
    counts: {
      total: skills.length,
      proficient: completedCount,
      familiar: familiarCount,
      learning: learningCount,
      notStarted: notStartedCount,
      remaining: skills.length - completedCount,
      selfReported: selfReportedCount,
      assessmentVerified: assessmentVerifiedCount,
      projectDemonstrated: projectDemonstratedCount,
      unverifiedClaims: unverifiedClaimCount,
    },
    remainingHours,
    categories,
    strongestCategory,
    weakestCategory,
    criticalMissingSkills: criticalMissingSkills.sort((a, b) => {
      const pa = PROFICIENCY_WEIGHTS[a.status] ?? 0;
      const pb = PROFICIENCY_WEIGHTS[b.status] ?? 0;
      return pa - pb || b.importanceWeight - a.importanceWeight || a.estimatedHours - b.estimatedHours;
    }),
    skills: enrichedSkills,
  };
}
