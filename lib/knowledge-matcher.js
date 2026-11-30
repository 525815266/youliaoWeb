const knowledgeEngine = require("../public/js/knowledge-engine");

function cleanupSkillsCollection(skills = []) {
  const list = Array.isArray(skills) ? skills : [];
  const report = {
    total: list.length,
    cleanedKeywordsCount: 0,
    fixedPlatformCount: 0,
    disabledNoisyCount: 0,
    unchangedCount: 0,
    changes: []
  };

  const cleaned = list.map((skill) => {
    if (!skill || typeof skill !== "object") return skill;
    const next = { ...skill };
    const diffs = [];

    const oldKeywords = Array.isArray(skill.keywords) ? skill.keywords : [];
    const newKeywords = knowledgeEngine.sanitizeKeywords(oldKeywords, 16);
    if (JSON.stringify(oldKeywords) !== JSON.stringify(newKeywords)) {
      next.keywords = newKeywords;
      report.cleanedKeywordsCount += 1;
      diffs.push(`清理关键词 ${oldKeywords.length}->${newKeywords.length}`);
    }

    // Detect obvious platform mislabeling (e.g., jd超红 labeled as taobao)
    const semanticText = [
      next.title || "",
      ...(next.keywords || []),
      ...(Array.isArray(next.samples) ? next.samples : [])
    ].join("\n");
    const inferredPlatform = knowledgeEngine.detectPlatformFromText(semanticText);
    if (inferredPlatform && next.platformKey && next.platformKey !== inferredPlatform && next.source === "learned") {
      diffs.push(`修正平台 ${next.platformKey}->${inferredPlatform}`);
      next.platformKey = inferredPlatform;
      report.fixedPlatformCount += 1;
    }

    // Quarantine noisy auto-learned entries that have zero valid keywords after cleanup
    const hasSamples = Array.isArray(next.samples) && next.samples.some((s) => {
      const clean = knowledgeEngine.normalizeText(s);
      return clean.length >= 3 && !/^\d{6,}/.test(clean);
    });
    if (
      next.source === "learned"
      && next.enabled !== false
      && next.learningMode !== "approved"
      && next.keywords.length === 0
      && !hasSamples
    ) {
      next.enabled = false;
      next.allowAutoReply = false;
      next.trainingStatus = "needs_optimization";
      report.disabledNoisyCount += 1;
      diffs.push("停用无有效关键词的自动学习项");
    }

    if (diffs.length) {
      next.updatedAt = new Date().toISOString();
      report.changes.push({
        id: next.id,
        title: next.title || "未命名",
        diffs
      });
    } else {
      report.unchangedCount += 1;
    }

    return next;
  });

  return { skills: cleaned, report };
}

module.exports = {
  ...knowledgeEngine,
  cleanupSkillsCollection
};
