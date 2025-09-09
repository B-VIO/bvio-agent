import * as fs from 'fs/promises';
import * as path from 'path';

export interface PolicyRule {
  type: string;
  pattern?: string;
  path?: string;
  domain?: string;
}

export interface PolicyConfig {
  allow: PolicyRule[];
  deny: PolicyRule[];
  require_approval: PolicyRule[];
}

export interface PolicyResult {
  allow: boolean;
  deny: boolean;
  requireApproval: boolean;
  reason?: string;
}

export class PolicyEngine {
  private config: PolicyConfig;
  private configPath?: string;

  constructor(configPath?: string) {
    this.configPath = configPath;
    this.config = {
      allow: [],
      deny: [],
      require_approval: []
    };

    if (configPath) {
      this.loadConfig(configPath);
    } else {
      this.loadDefaultPolicy();
    }
  }

  async loadConfig(configPath: string): Promise<void> {
    try {
      const content = await fs.readFile(configPath, 'utf-8');
      this.config = JSON.parse(content);
    } catch (error) {
      console.error('Failed to load policy config:', error);
      this.loadDefaultPolicy();
    }
  }

  private loadDefaultPolicy(): void {
    this.config = {
      allow: [
        { type: 'shell', pattern: '^(ls|pwd|echo|cat)\\b' },
        { type: 'file_read', path: '*.md' },
        { type: 'file_read', path: '*.txt' }
      ],
      deny: [
        { type: 'shell', pattern: 'rm -rf /' },
        { type: 'shell', pattern: 'sudo' },
        { type: 'network', domain: '*.onion' }
      ],
      require_approval: [
        { type: 'file_write' },
        { type: 'file_delete' },
        { type: 'network' },
        { type: 'system' }
      ]
    };
  }

  async evaluate(action: any): Promise<PolicyResult> {
    // Check deny list first
    for (const rule of this.config.deny) {
      if (this.matchesRule(action, rule)) {
        return {
          allow: false,
          deny: true,
          requireApproval: false,
          reason: `Denied by policy: ${JSON.stringify(rule)}`
        };
      }
    }

    // Check allow list
    let isAllowed = false;
    for (const rule of this.config.allow) {
      if (this.matchesRule(action, rule)) {
        isAllowed = true;
        break;
      }
    }

    // Check approval requirements
    let requiresApproval = false;
    for (const rule of this.config.require_approval) {
      if (this.matchesRule(action, rule)) {
        requiresApproval = true;
        break;
      }
    }

    return {
      allow: isAllowed || requiresApproval,
      deny: false,
      requireApproval: requiresApproval
    };
  }

  private matchesRule(action: any, rule: PolicyRule): boolean {
    if (rule.type !== action.type) {
      return false;
    }

    if (rule.pattern && action.command) {
      const regex = new RegExp(rule.pattern);
      return regex.test(action.command);
    }

    if (rule.path && action.path) {
      // Simple glob matching
      const pattern = rule.path.replace('*', '.*');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(action.path);
    }

    if (rule.domain && action.domain) {
      const pattern = rule.domain.replace('*', '.*');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(action.domain);
    }

    // If only type matches and no other conditions, it's a match
    return true;
  }

  async listRules(): Promise<PolicyConfig> {
    return this.config;
  }

  async validateFile(filePath: string): Promise<boolean> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const config = JSON.parse(content) as PolicyConfig;
      
      // Basic validation
      if (!Array.isArray(config.allow)) return false;
      if (!Array.isArray(config.deny)) return false;
      if (!Array.isArray(config.require_approval)) return false;
      
      // Validate each rule
      const allRules = [...config.allow, ...config.deny, ...config.require_approval];
      for (const rule of allRules) {
        if (!rule.type) return false;
      }
      
      return true;
    } catch {
      return false;
    }
  }
}