/**
 * Basic tests for the OpenClaw Skills Analyzer
 */

const SkillsAnalyzer = require('../src/analyzer');
const { generateReport } = require('../src/reporter');
const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;

function assert(condition, name) {
  if (condition) {
    console.log(`  ✅ ${name}`);
    passed++;
  } else {
    console.log(`  ❌ ${name}`);
    failed++;
  }
}

async function runTests() {
  console.log('🧪 Running Tests\n');

  // Test 1: Load sample data
  console.log('── Load & Categorize ──');
  const analyzer = new SkillsAnalyzer();
  analyzer.skills = analyzer._getSampleData();
  const result = analyzer.analyze();
  
  assert(result.total === 30, 'Should load 30 sample skills');
  assert(result.insights.diversityIndex > 0, 'Should find multiple categories');
  assert(result.insights.distributionGini > 0, 'Should compute Gini coefficient');

  // Test 2: Category detection
  console.log('\n── Category Detection ──');
  const webSkill = { name: 'web-search', description: 'Search the web', tags: ['search'] };
  const dbSkill = { name: 'sql-runner', description: 'Execute SQL', tags: ['database'] };
  const otherSkill = { name: 'xyz-random', description: 'Random stuff', tags: [] };

  assert(analyzer._detectCategory(webSkill) === 'web-search', 'Detect web-search category');
  assert(analyzer._detectCategory(dbSkill) === 'database', 'Detect database category');
  assert(analyzer._detectCategory(otherSkill) === 'other', 'Default to other');

  // Test 3: Quality scoring
  console.log('\n── Quality Scoring ──');
  const high = { name: 'good', description: 'A very detailed description of a skill that does many things well', tags: ['a', 'b', 'c', 'd'], author: 'test', version: '1.0', repository: 'http://', license: 'MIT', readme: true };
  const low = { name: 'x' };
  
  assert(analyzer._qualityScore(high) > 50, 'High quality skill scores above 50');
  assert(analyzer._qualityScore(low) < 20, 'Low quality skill scores below 20');

  // Test 4: Report generation
  console.log('\n── Report Generation ──');
  const reportDir = path.join(__dirname, '..', 'reports');
  // Ensure clean state
  if (fs.existsSync(reportDir)) {
    fs.rmSync(reportDir, { recursive: true });
  }
  
  const { mdPath, jsonPath } = await generateReport(null);
  assert(fs.existsSync(mdPath), 'Markdown report created');
  assert(fs.existsSync(jsonPath), 'JSON report created');
  
  const mdContent = fs.readFileSync(mdPath, 'utf-8');
  assert(mdContent.includes('Top Categories'), 'Report includes Top Categories section');
  assert(mdContent.includes('miaoquai.com'), 'Report includes miaoquai.com link');

  // Summary
  console.log(`\n${'━'.repeat(45)}`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(console.error);
