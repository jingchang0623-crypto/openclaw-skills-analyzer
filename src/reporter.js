#!/usr/bin/env node

/**
 * 🦞 OpenClaw Skills Reporter
 * 
 * Generates Markdown and JSON reports from skills analysis
 */

const fs = require('fs');
const path = require('path');
const SkillsAnalyzer = require('./analyzer');

const REPORT_DIR = path.join(__dirname, '..', 'reports');

async function generateReport(source) {
  const analyzer = new SkillsAnalyzer({ verbose: true });
  await analyzer.loadSkills(source);
  const result = analyzer.analyze();

  // Ensure reports directory exists
  if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });

  // ─── Markdown Report ──────────────────────────────────────────
  const date = new Date().toISOString().split('T')[0];
  const mdPath = path.join(REPORT_DIR, `${date}.md`);
  
  let md = `# 🦞 OpenClaw Skills Ecosystem Analysis\n\n`;
  md += `> Generated: ${result.timestamp}\n`;
  md += `> Total Skills: **${result.total}** | Categories: **${result.insights.diversityIndex}**\n`;
  md += `> Distribution Gini: **${result.insights.distributionGini}** (0=even, 1=concentrated)\n\n`;
  md += `---\n\n`;

  md += `## 🔥 Top Categories\n\n`;
  md += `| Category | Skills | Share | Quality |\n`;
  md += `|----------|--------|-------|----------|\n`;
  for (const cat of result.insights.topCategories) {
    md += `| ${cat.label} | ${cat.count} | ${cat.percentage} | ${cat.avgQuality.toFixed(0)}/100 |\n`;
  }

  md += `\n## 🎯 Coverage Gaps\n\n`;
  md += `| Category | Skills | Why It Matters |\n`;
  md += `|----------|--------|---------------|\n`;
  const gapReasons = {
    'gaming': 'AI agents in gaming is an emerging field',
    'crm': 'Business automation needs are growing',
    'education': 'EdTech + AI is a hot market',
    'calendar': 'Scheduling remains a universal pain point',
    'monitoring': 'Observability for AI workflows is underserved'
  };
  for (const cat of result.insights.underservedCategories) {
    md += `| ${cat.label} | ${cat.count} | ${gapReasons[cat.key] || 'Niche with potential'} |\n`;
  }

  md += `\n## ⭐ Highest Quality Categories\n\n`;
  for (const cat of result.insights.highestQuality) {
    md += `- **${cat.label}** — ${cat.avgQuality.toFixed(0)}/100 avg quality score\n`;
  }

  md += `\n## 💡 Recommendations\n\n`;
  md += `1. **High-impact contribution areas**: Categories with high quality but low count\n`;
  md += `2. **Growth opportunities**: Underserved categories aligned with market trends\n`;
  md += `3. **Quality improvements**: Add README, tags, and license to boost discoverability\n\n`;
  md += `---\n\n`;
  md += `*Report by [miaoquai.com](https://miaoquai.com) — Your AI Tool Navigator* 🦞\n`;

  fs.writeFileSync(mdPath, md);
  console.log(`📄 Markdown report: ${mdPath}`);

  // ─── JSON Report ─────────────────────────────────────────────
  const jsonPath = path.join(REPORT_DIR, `${date}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2));
  console.log(`📊 JSON report: ${jsonPath}`);

  return { mdPath, jsonPath, result };
}

if (require.main === module) {
  const source = process.argv[2] || null;
  generateReport(source).catch(console.error);
}

module.exports = { generateReport };
