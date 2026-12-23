'use strict';

const VALID_OPTIONS = new Set(['A', 'B', 'C', 'D']);

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/**
 * Deterministic tie-breaking: A > B > C > D
 */
function pickDominantOption(counts) {
  const priority = ['A', 'B', 'C', 'D'];
  let best = 'A';
  let bestVal = counts.A;
  for (const key of priority) {
    if (counts[key] > bestVal) {
      best = key;
      bestVal = counts[key];
    }
  }
  return best;
}

/**
 * Maps (main_type, dominant_option, counts, gender) -> one of the 12 subtype codes.
 * All 12 subtypes are reachable and map strictly to the PRD definitions.
 */
function resolveSubtypeCode({ mainType, dominantOption, counts, gender }) {
  if (mainType === 'Alpha') {
    if (gender === 'male') {
      // 男·女Alpha: 隐秘克制、偏系统理性 (C > B 且主导为A)
      if (dominantOption === 'A' && counts.C > counts.B) {
        return 'male_female_alpha';
      }
      // 男·男Alpha: 恒星核心等离子体
      return 'male_male_alpha';
    }
    // female
    // 女·男Alpha: 反物质风暴 (Exploratory Alpha / 高能量B主导或高B倾向)
    if (dominantOption === 'B' || (counts.B > counts.C && counts.B > counts.D)) {
      return 'female_male_alpha';
    }
    // 女·女Alpha: 量子刀锋金属 (极致理性主导)
    return 'female_female_alpha';
  }

  if (mainType === 'Beta') {
    if (gender === 'male') {
      // 男·女Beta: 深空黑咖啡星云 (清醒疏离, 情感倾向D高于强主导A)
      if (counts.D > counts.A) {
        return 'male_female_beta';
      }
      // 男·男Beta: 冷态计算云
      return 'male_male_beta';
    }
    // female
    // 女·男Beta: 行星生态森林 (温和守序, 情绪缓冲D高于A)
    if (counts.D > counts.A) {
      return 'female_male_beta';
    }
    // 女·女Beta: 星际基础物质
    return 'female_female_beta';
  }

  // Omega
  if (gender === 'female') {
    // 女·男Omega: 星际蜜糖气态云 (外放/高探索或行动力 A+B > C)
    if (counts.A + counts.B > counts.C) {
      return 'female_male_omega';
    }
    // 女·女Omega: 恒星温室光
    return 'female_female_omega';
  }
  // male
  // 男·女Omega: 星海潮汐酒 (克制内敛, C > A+B)
  if (counts.C > counts.A + counts.B) {
    return 'male_female_omega';
  }
  // 男·男Omega: 星际棉花糖彗尾
  return 'male_male_omega';
}

function matchPairingsForType(type, types, pairings) {
  const direct = pairings.filter(
    (p) => p.type_a_code === type.code || p.type_b_code === type.code
  );
  if (direct.length > 0) {
    return {
      isFallback: false,
      note: '',
      items: direct
    };
  }

  // For types not directly listed in the 6 official formulas (e.g., 女·女Alpha, 男·男Omega),
  // provide official formulas belonging to the same main type without inventing new lore.
  const typeMap = new Map(types.map((t) => [t.code, t]));
  const sameMainType = pairings.filter((p) => {
    const typeA = typeMap.get(p.type_a_code);
    const typeB = typeMap.get(p.type_b_code);
    return (typeA && typeA.main_type === type.main_type) || (typeB && typeB.main_type === type.main_type);
  });

  return {
    isFallback: true,
    note: `当前「${type.name}」未直接出现在6组宇宙级配对公式中，以下为同属「${type.main_type}」主类型的官方配对公式供参考。`,
    items: sameMainType
  };
}

function formatType(type) {
  if (!type) return null;
  return {
    ...type,
    trait_list: String(type.traits || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)
  };
}

function evaluateTest({ gender, answers, questions, types, pairings }) {
  if (gender !== 'male' && gender !== 'female') {
    throw createHttpError(400, '请选择性别后再提交测试');
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    throw createHttpError(500, '题库暂无可用题目');
  }

  const answerMap = new Map();
  if (Array.isArray(answers)) {
    for (const item of answers) {
      if (item && item.questionId !== undefined && typeof item.option === 'string') {
        answerMap.set(Number(item.questionId), item.option.toUpperCase().trim());
      }
    }
  } else if (answers && typeof answers === 'object') {
    for (const [key, val] of Object.entries(answers)) {
      if (typeof val === 'string') {
        answerMap.set(Number(key), val.toUpperCase().trim());
      }
    }
  }

  const counts = { A: 0, B: 0, C: 0, D: 0 };
  const normalizedAnswers = [];

  for (const q of questions) {
    const chosen = answerMap.get(Number(q.id));
    if (!chosen || !VALID_OPTIONS.has(chosen)) {
      throw createHttpError(400, '请完成所有题目后再提交测试');
    }
    counts[chosen] += 1;
    normalizedAnswers.push({ questionId: Number(q.id), option: chosen });
  }

  const dominantOption = pickDominantOption(counts);
  const mainType =
    dominantOption === 'A' || dominantOption === 'B'
      ? 'Alpha'
      : dominantOption === 'C'
      ? 'Beta'
      : 'Omega';

  const typeCode = resolveSubtypeCode({
    mainType,
    dominantOption,
    counts,
    gender
  });

  const matchedType = types.find((t) => t.code === typeCode);
  if (!matchedType) {
    throw createHttpError(500, `未找到对应人格类型配置：${typeCode}`);
  }

  const pairingMatch = matchPairingsForType(matchedType, types, pairings);

  return {
    gender,
    counts,
    dominant_option: dominantOption,
    tendency_label:
      dominantOption === 'B'
        ? 'Exploratory Alpha（归入Alpha大类）'
        : dominantOption === 'A'
        ? 'Alpha'
        : dominantOption === 'C'
        ? 'Beta'
        : 'Omega',
    main_type: mainType,
    answers: normalizedAnswers,
    total_questions: questions.length,
    type: formatType(matchedType),
    pairings: pairingMatch
  };
}

module.exports = {
  evaluateTest,
  formatType,
  matchPairingsForType,
  pickDominantOption,
  resolveSubtypeCode
};
