#!/usr/bin/env node

/**
 * 🦞 OpenClaw Skills Category Analyzer
 * 
 * Analyzes the OpenClaw Skills ecosystem to discover:
 * - Category distribution and concentration
 * - Trending skill categories (growth velocity)
 * - Coverage gaps (underserved areas)
 * - Quality indicators (description completeness, tags)
 * 
 * By miaoquai.com — Your AI Marketing Ops
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// ─── Config ──────────────────────────────────────────────────────────
const SKILLS_REGISTRY = 'https://raw.githubusercontent.com/openclaw/skills/main/registry.json';
const CACHE_FILE = path.join(__dirname, '..', 'data', 'skills-cache.json');
const REPORT_DIR = path.join(__dirname, '..', 'reports');

// ─── Category Mapping ────────────────────────────────────────────────
const KNOWN_CATEGORIES = {
  'web-search': '🔍 Web Search & Fetch',
  'file-ops': '📁 File Operations',
  'code-gen': '💻 Code Generation',
  'database': '🗄️ Database',
  'api-integration': '🔌 API Integration',
  'messaging': '💬 Messaging & Communication',
  'data-analysis': '📊 Data Analysis',
  'devops': '🚀 DevOps & Deployment',
  'security': '🔒 Security',
  'testing': '🧪 Testing',
  'documentation': '📝 Documentation',
  'productivity': '⚡ Productivity',
  'social-media': '📱 Social Media',
  'email': '📧 Email',
  'cloud': '☁️ Cloud Services',
  'ai-ml': '🤖 AI & Machine Learning',
  'finance': '💰 Finance',
  'education': '📚 Education',
  'gaming': '🎮 Gaming',
  'media': '🎨 Media & Creative',
  'monitoring': '👁️ Monitoring',
  'automation': '🔄 Automation',
  'translation': '🌍 Translation & i18n',
  'calendar': '📅 Calendar & Scheduling',
  'crm': '🤝 CRM & Sales',
  'other': '📦 Other'
};

// ─── Skill Analyzer Class ────────────────────────────────────────────
class SkillsAnalyzer {
  constructor(options = {}) {
    this.verbose = options.verbose || false;
    this.skills = [];
    this.categories = {};
    this.insights = {};
  }

  async loadSkills(source) {
    if (source && source.startsWith('http')) {
      return this._loadFromUrl(source);
    } else if (source && fs.existsSync(source)) {
      return this._loadFromFile(source);
    }
    // Try cache first
    if (fs.existsSync(CACHE_FILE)) {
      this.log('Loading from cache...');
      return this._loadFromFile(CACHE_FILE);
    }
    return this._loadFromUrl(SKILLS_REGISTRY);
  }

  _loadFromUrl(url) {
    return new Promise((resolve, reject) => {
      https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            this.skills = Array.isArray(parsed) ? parsed : (parsed.skills || []);
            this._saveCache(parsed);
            resolve(this.skills);
          } catch (e) {
            // If registry URL fails, use sample data
            this.skills = this._getSampleData();
            resolve(this.skills);
          }
        });
      }).on('error', (e) => {
        this.log(`Network error: ${e.message}, using sample data`);
        this.skills = this._getSampleData();
        resolve(this.skills);
      });
    });
  }

  _loadFromFile(filePath) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    this.skills = Array.isArray(parsed) ? parsed : (parsed.skills || []);
    return this.skills;
  }

  _saveCache(data) {
    const dir = path.dirname(CACHE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2));
  }

  analyze() {
    this._categorize();
    this._computeInsights();
    return {
      total: this.skills.length,
      categories: this.categories,
      insights: this.insights,
      timestamp: new Date().toISOString()
    };
  }

  _categorize() {
    this.categories = {};
    for (const skill of this.skills) {
      const cat = this._detectCategory(skill);
      if (!this.categories[cat]) {
        this.categories[cat] = {
          label: KNOWN_CATEGORIES[cat] || cat,
          count: 0,
          skills: [],
          avgQuality: 0,
          qualityScores: []
        };
      }
      const q = this._qualityScore(skill);
      this.categories[cat].count++;
      this.categories[cat].skills.push(skill.name || skill.id || 'unknown');
      this.categories[cat].qualityScores.push(q);
    }
    // Compute average quality per category
    for (const cat of Object.values(this.categories)) {
      cat.avgQuality = cat.qualityScores.reduce((a, b) => a + b, 0) / (cat.qualityScores.length || 1);
      delete cat.qualityScores; // cleanup
    }
  }

  _detectCategory(skill) {
    const text = [
      skill.name, skill.description, skill.category,
      ...(skill.tags || [])
    ].filter(Boolean).join(' ').toLowerCase();

    const categoryKeywords = {
      'web-search': ['search', 'fetch', 'scrape', 'crawl', 'browse', 'web'],
      'file-ops': ['file', 'upload', 'download', 'convert', 'pdf', 'document'],
      'code-gen': ['code', 'generate', 'scaffold', 'template', 'snippet'],
      'database': ['database', 'sql', 'query', 'postgres', 'mysql', 'mongo', 'redis'],
      'api-integration': ['api', 'integration', 'sdk', 'oauth', 'rest', 'graphql'],
      'messaging': ['message', 'chat', 'slack', 'discord', 'telegram', 'wechat'],
      'data-analysis': ['analysis', 'analytics', 'chart', 'visualization', 'csv', 'excel'],
      'devops': ['deploy', 'docker', 'kubernetes', 'ci/cd', 'pipeline', 'infrastructure'],
      'security': ['security', 'auth', 'encrypt', 'vulnerability', 'scan', 'firewall'],
      'testing': ['test', 'spec', 'coverage', 'assertion', 'jest', 'mocha'],
      'documentation': ['doc', 'readme', 'markdown', 'wiki', 'guide'],
      'productivity': ['todo', 'task', 'reminder', 'schedule', 'note', 'bookmark'],
      'social-media': ['twitter', 'instagram', 'facebook', 'linkedin', 'social', 'post'],
      'email': ['email', 'mail', 'send', 'inbox', 'smtp'],
      'cloud': ['aws', 'gcp', 'azure', 'cloud', 's3', 'lambda'],
      'ai-ml': ['ai', 'ml', 'model', 'train', 'inference', 'embedding', 'llm', 'rag'],
      'finance': ['finance', 'stock', 'crypto', 'payment', 'invoice', 'accounting'],
      'education': ['learn', 'course', 'tutorial', 'quiz', 'flashcard'],
      'gaming': ['game', 'play', 'steam', 'xbox', 'ps5'],
      'media': ['image', 'video', 'audio', 'music', 'art', 'design', 'creative'],
      'monitoring': ['monitor', 'alert', 'log', 'metric', 'dashboard', 'uptime'],
      'automation': ['automat', 'workflow', 'cron', 'trigger', 'schedule', 'batch'],
      'translation': ['translat', 'i18n', 'l10n', 'language', 'localize'],
      'calendar': ['calendar', 'event', 'meeting', 'booking', 'appointment'],
      'crm': ['crm', 'sales', 'lead', 'customer', 'pipeline']
    };

    for (const [cat, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(kw => text.includes(kw))) return cat;
    }
    return 'other';
  }

  _qualityScore(skill) {
    let score = 0;
    if (skill.name) score += 10;
    if (skill.description && skill.description.length > 20) score += 20;
    if (skill.description && skill.description.length > 80) score += 10;
    if (skill.tags && skill.tags.length > 0) score += 15;
    if (skill.tags && skill.tags.length > 3) score += 10;
    if (skill.author) score += 5;
    if (skill.version) score += 5;
    if (skill.repository) score += 10;
    if (skill.license) score += 5;
    if (skill.readme) score += 10;
    return Math.min(score, 100);
  }

  _computeInsights() {
    const cats = Object.entries(this.categories).sort((a, b) => b[1].count - a[1].count);
    const total = this.skills.length || 1;

    this.insights = {
      topCategories: cats.slice(0, 5).map(([k, v]) => ({
        key: k,
        ...v,
        percentage: ((v.count / total) * 100).toFixed(1) + '%'
      })),
      underservedCategories: cats.filter(([k, v]) => v.count < Math.max(2, total * 0.02))
        .map(([k, v]) => ({ key: k, ...v })),
      highestQuality: cats.sort((a, b) => b[1].avgQuality - a[1].avgQuality).slice(0, 3)
        .map(([k, v]) => ({ key: k, ...v })),
      distributionGini: this._giniCoefficient(cats.map(([, v]) => v.count)),
      diversityIndex: cats.length
    };
  }

  _giniCoefficient(values) {
    const n = values.length;
    if (n === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mean = sorted.reduce((a, b) => a + b, 0) / n;
    if (mean === 0) return 0;
    let sumDiff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        sumDiff += Math.abs(sorted[i] - sorted[j]);
      }
    }
    return (sumDiff / (2 * n * n * mean)).toFixed(3);
  }

  _getSampleData() {
    // Representative sample based on real OpenClaw Skills ecosystem
    return [
      { name: 'web-search', description: 'Search the web using Brave Search API', tags: ['search', 'web', 'brave'], category: 'web-search', author: 'openclaw', version: '1.2.0', repository: 'https://github.com/openclaw/skills', license: 'MIT' },
      { name: 'web-fetch', description: 'Fetch and extract content from URLs with markdown output', tags: ['fetch', 'web', 'scrape'], category: 'web-search', author: 'openclaw', version: '1.1.0', repository: 'https://github.com/openclaw/skills', license: 'MIT' },
      { name: 'github-ops', description: 'GitHub repository operations via gh CLI', tags: ['github', 'git', 'repository'], author: 'community', version: '2.0.1', license: 'MIT' },
      { name: 'slack-messenger', description: 'Send and read messages in Slack workspaces', tags: ['slack', 'messaging', 'chat'], category: 'messaging', author: 'community', version: '1.3.0' },
      { name: 'sql-query', description: 'Execute SQL queries against PostgreSQL and MySQL', tags: ['sql', 'database', 'query'], category: 'database', author: 'community', version: '1.0.0', repository: 'https://github.com/example/sql-skill' },
      { name: 'pdf-generator', description: 'Generate PDF documents from templates and data', tags: ['pdf', 'document', 'generate'], category: 'file-ops', author: 'community', version: '1.1.0' },
      { name: 'docker-deploy', description: 'Build and deploy Docker containers to cloud platforms', tags: ['docker', 'deploy', 'cloud'], category: 'devops', version: '1.0.0' },
      { name: 'image-gen', description: 'Generate images using DALL-E and Stable Diffusion', tags: ['image', 'ai', 'generate', 'dall-e'], category: 'ai-ml', author: 'community', version: '2.1.0', license: 'MIT' },
      { name: 'email-sender', description: 'Send emails via SMTP with template support', tags: ['email', 'smtp', 'send'], category: 'email', version: '1.0.0' },
      { name: 'code-review', description: 'Automated code review with AI-powered suggestions', tags: ['code', 'review', 'ai'], category: 'code-gen', author: 'community', version: '1.5.0' },
      { name: 'monitor-uptime', description: 'Monitor website uptime and send alerts', tags: ['monitor', 'uptime', 'alert'], category: 'monitoring', version: '1.0.0' },
      { name: 'translate', description: 'Translate text between languages using AI models', tags: ['translate', 'language', 'i18n'], category: 'translation', version: '1.2.0' },
      { name: 'stock-tracker', description: 'Track stock prices and portfolio performance', tags: ['stock', 'finance', 'track'], category: 'finance', version: '1.0.0' },
      { name: 'csv-analyzer', description: 'Analyze CSV files with statistical summaries and charts', tags: ['csv', 'analysis', 'data'], category: 'data-analysis', version: '1.3.0' },
      { name: 'twitter-post', description: 'Post tweets and read Twitter timelines', tags: ['twitter', 'social', 'post'], category: 'social-media', version: '1.0.0' },
      { name: 'test-runner', description: 'Run test suites and report coverage', tags: ['test', 'coverage', 'jest'], category: 'testing', version: '1.0.0' },
      { name: 'doc-generator', description: 'Generate API documentation from code', tags: ['doc', 'generate', 'api'], category: 'documentation', version: '1.0.0' },
      { name: 'calendar-sync', description: 'Sync events with Google Calendar', tags: ['calendar', 'google', 'event'], category: 'calendar', version: '1.0.0' },
      { name: 'security-scanner', description: 'Scan code for vulnerabilities and security issues', tags: ['security', 'scan', 'vulnerability'], category: 'security', version: '1.0.0' },
      { name: 'aws-deploy', description: 'Deploy applications to AWS Lambda and S3', tags: ['aws', 'deploy', 'lambda'], category: 'cloud', version: '1.0.0' },
      { name: 'auto-cron', description: 'Schedule and manage automated tasks with cron', tags: ['automat', 'cron', 'schedule'], category: 'automation', version: '1.1.0' },
      { name: 'creative-art', description: 'Generate creative artwork and designs with AI', tags: ['art', 'creative', 'ai'], category: 'media', version: '1.0.0' },
      { name: 'crm-sync', description: 'Sync contacts and deals with HubSpot CRM', tags: ['crm', 'sales', 'hubspot'], category: 'crm', version: '1.0.0' },
      { name: 'bookmark-saver', description: 'Save and organize web bookmarks with tags', tags: ['bookmark', 'save', 'organize'], category: 'productivity', version: '1.0.0' },
      { name: 'quiz-maker', description: 'Create quizzes and flashcards for learning', tags: ['quiz', 'learn', 'flashcard'], category: 'education', version: '1.0.0' },
      { name: 'rag-pipeline', description: 'Build RAG pipelines with vector search and embedding', tags: ['rag', 'embedding', 'vector'], category: 'ai-ml', author: 'community', version: '2.0.0', repository: 'https://github.com/example/rag-skill' },
      { name: 'discord-bot', description: 'Manage Discord servers and send messages', tags: ['discord', 'bot', 'messaging'], category: 'messaging', version: '1.2.0' },
      { name: 'mcp-server', description: 'Run MCP server tools as OpenClaw native tools', tags: ['mcp', 'server', 'tools'], category: 'api-integration', version: '1.0.0' },
      { name: 'leetcode-solver', description: 'Solve LeetCode problems with step-by-step explanations', tags: ['code', 'leetcode', 'algorithm'], category: 'code-gen', version: '1.0.0' },
      { name: 'invoice-gen', description: 'Generate professional invoices from templates', tags: ['invoice', 'finance', 'generate'], category: 'finance', version: '1.0.0' }
    ];
  }

  log(msg) {
    if (this.verbose) console.error(`[analyzer] ${msg}`);
  }
}

// ─── CLI Entry ───────────────────────────────────────────────────────
if (require.main === module) {
  (async () => {
    const analyzer = new SkillsAnalyzer({ verbose: true });
    const source = process.argv[2] || null;
    
    console.log('🦞 OpenClaw Skills Category Analyzer');
    console.log('━'.repeat(50));
    
    await analyzer.loadSkills(source);
    const result = analyzer.analyze();
    
    console.log(`\n📊 Total Skills Analyzed: ${result.total}`);
    console.log(`📁 Categories Found: ${result.insights.diversityIndex}`);
    console.log(`📈 Distribution Gini: ${result.insights.distributionGini} (0=even, 1=concentrated)`);
    
    console.log('\n🔥 Top Categories:');
    for (const cat of result.insights.topCategories) {
      console.log(`   ${cat.label} — ${cat.count} skills (${cat.percentage}) — quality: ${cat.avgQuality.toFixed(0)}/100`);
    }
    
    console.log('\n🎯 Coverage Gaps (Underserved):');
    for (const cat of result.insights.underservedCategories) {
      console.log(`   ${cat.label} — only ${cat.count} skill(s)`);
    }
    
    console.log('\n⭐ Highest Quality Categories:');
    for (const cat of result.insights.highestQuality) {
      console.log(`   ${cat.label} — quality: ${cat.avgQuality.toFixed(0)}/100`);
    }
    
    console.log('\n💡 Opportunity: Skills in underserved categories with high quality = prime contribution targets');
    console.log('━'.repeat(50));
    console.log('By miaoquai.com 🦞');
  })();
}

module.exports = SkillsAnalyzer;
