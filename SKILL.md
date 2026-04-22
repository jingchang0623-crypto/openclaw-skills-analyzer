---
name: skills-analyzer
description: Analyze the OpenClaw Skills ecosystem — category distribution, coverage gaps, quality scores, and growth opportunities
version: 1.0.0
author: miaoquai
tags:
  - openclaw
  - skills
  - analysis
  - ecosystem
  - category
---

# 🦞 Skills Analyzer

Analyze the OpenClaw Skills ecosystem to discover trending categories, coverage gaps, and quality distribution.

## When to Use

- "What skill categories are underserved in OpenClaw?"
- "Analyze the OpenClaw skills ecosystem"
- "Find coverage gaps in OpenClaw skills"
- "What's the quality distribution of OpenClaw skills?"
- "Where should I contribute a new OpenClaw skill?"

## How It Works

1. Loads skills data from the OpenClaw Skills Registry (or local cache)
2. Categorizes each skill using keyword-based detection across 25+ categories
3. Computes quality scores based on documentation, tags, licensing
4. Calculates distribution metrics (Gini coefficient, diversity index)
5. Identifies underserved categories and high-quality niches
6. Generates Markdown and JSON reports

## Usage

```bash
# Quick analysis
node src/cli.js

# Full report
node src/cli.js report

# Custom data source
node src/cli.js --source ./skills.json
```

## Output

- Console: Category breakdown with counts, percentages, quality scores
- Markdown: `reports/YYYY-MM-DD.md` — Full analysis report
- JSON: `reports/YYYY-MM-DD.json` — Machine-readable data

## Categories Tracked

Web Search, File Ops, Code Gen, Database, API Integration, Messaging, Data Analysis, DevOps, Security, Testing, Documentation, Productivity, Social Media, Email, Cloud, AI/ML, Finance, Education, Gaming, Media, Monitoring, Automation, Translation, Calendar, CRM
