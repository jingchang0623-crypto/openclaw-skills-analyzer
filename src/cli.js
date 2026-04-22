#!/usr/bin/env node

/**
 * 🦞 OpenClaw Skills Category Analyzer - CLI
 * 
 * Usage:
 *   node src/cli.js                  # Analyze default registry
 *   node src/cli.js report           # Generate report
 *   node src/cli.js --source <path>  # Analyze local file
 *   node src/cli.js --verbose        # Verbose mode
 */

const { generateReport } = require('./reporter');
const SkillsAnalyzer = require('./analyzer');

const args = process.argv.slice(2);
const flags = {
  source: null,
  verbose: false,
  report: false
};

for (let i = 0; i < args.length; i++) {
  switch (args[i]) {
    case '--source':
    case '-s':
      flags.source = args[++i];
      break;
    case '--verbose':
    case '-v':
      flags.verbose = true;
      break;
    case 'report':
    case '--report':
    case '-r':
      flags.report = true;
      break;
    case 'help':
    case '--help':
    case '-h':
      console.log(`
🦞 OpenClaw Skills Category Analyzer

Usage:
  node src/cli.js [command] [options]

Commands:
  (default)     Analyze and display results
  report        Generate Markdown + JSON reports

Options:
  --source, -s  Path to local skills JSON file
  --verbose, -v Enable verbose logging
  --help, -h    Show this help

Examples:
  node src/cli.js
  node src/cli.js report --verbose
  node src/cli.js --source ./my-skills.json
`);
      process.exit(0);
      break;
  }
}

async function main() {
  if (flags.report) {
    await generateReport(flags.source);
  } else {
    const analyzer = new SkillsAnalyzer({ verbose: flags.verbose });
    await analyzer.loadSkills(flags.source);
    const result = analyzer.analyze();

    console.log('🦞 OpenClaw Skills Category Analyzer');
    console.log('━'.repeat(45));
    console.log(`📊 Total: ${result.total} | Categories: ${result.insights.diversityIndex}`);
    console.log(`📈 Gini: ${result.insights.distributionGini}`);

    console.log('\n🔥 Top Categories:');
    result.insights.topCategories.forEach(c => {
      console.log(`  ${c.label} — ${c.count} (${c.percentage})`);
    });

    console.log('\n🎯 Gaps:');
    result.insights.underservedCategories.forEach(c => {
      console.log(`  ${c.label} — ${c.count}`);
    });
  }
}

main().catch(console.error);
