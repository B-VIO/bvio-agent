import { EventEmitter } from 'events';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { PromptEvent, DecisionEvent } from '@b-vio/violoop-protocol';
import { PolicyEngine } from './policy';
import { HookManager } from './hooks';
import { PluginManager } from './plugins';

export interface AgentOptions {
  model?: string;
  policyFile?: string;
  requireApproval?: boolean;
  dryRun?: boolean;
}

export class Agent extends EventEmitter {
  private policy: PolicyEngine;
  private hooks: HookManager;
  private plugins: PluginManager;
  private options: AgentOptions;

  constructor(options: AgentOptions = {}) {
    super();
    this.options = {
      model: 'claude-3',
      requireApproval: true,
      dryRun: false,
      ...options
    };

    this.policy = new PolicyEngine(options.policyFile);
    this.hooks = new HookManager();
    this.plugins = new PluginManager();

    this.setupHooks();
  }

  private setupHooks() {
    this.hooks.on('beforeAction', async (action: any) => {
      const decision = await this.requestApproval(action);
      if (decision.decision === 'reject') {
        throw new Error(`Action rejected: ${decision.reason}`);
      }
      return decision;
    });

    this.hooks.on('afterAction', (result: any) => {
      this.emit('actionCompleted', result);
    });
  }

  async run(prompt: string): Promise<void> {
    console.log(chalk.cyan('Processing:'), prompt);

    // Parse prompt into actions
    const actions = await this.parsePrompt(prompt);

    for (const action of actions) {
      // Check policy
      const policyResult = await this.policy.evaluate(action);
      
      if (policyResult.deny) {
        console.log(chalk.red('✗ Denied by policy:'), action.command);
        continue;
      }

      if (policyResult.requireApproval && this.options.requireApproval) {
        const decision = await this.requestApproval(action);
        if (decision.decision === 'reject') {
          console.log(chalk.yellow('⚠ Rejected:'), action.command);
          continue;
        }
      }

      if (!this.options.dryRun) {
        await this.executeAction(action);
        console.log(chalk.green('✓ Executed:'), action.command);
      } else {
        console.log(chalk.blue('○ Would execute:'), action.command);
      }
    }
  }

  async plan(prompt: string): Promise<string> {
    const actions = await this.parsePrompt(prompt);
    const plan = actions.map((action, index) => {
      const risk = this.assessRisk(action);
      return `${index + 1}. [${risk}] ${action.type}: ${action.command}`;
    }).join('\\n');
    
    return plan;
  }

  private async parsePrompt(prompt: string): Promise<any[]> {
    // This would integrate with the AI model
    // For now, return mock actions
    return [
      {
        type: 'shell',
        command: 'ls -la',
        risk_level: 'low'
      }
    ];
  }

  private async requestApproval(action: any): Promise<DecisionEvent> {
    const promptEvent: PromptEvent = {
      id: this.generateId(),
      timestamp: Date.now(),
      nonce: this.generateNonce(),
      source: {
        component: 'agent',
        session_id: this.generateId()
      },
      action: {
        type: action.type,
        command: action.command,
        parameters: action.parameters
      },
      risk_level: this.assessRisk(action)
    };

    // Emit for external approval systems
    this.emit('approvalRequest', promptEvent);

    // Local CLI approval
    if (this.options.requireApproval) {
      const { approve } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'approve',
          message: `Allow ${action.type}: ${action.command}?`,
          default: false
        }
      ]);

      return {
        id: this.generateId(),
        prompt_id: promptEvent.id,
        timestamp: Date.now(),
        decision: approve ? 'approve' : 'reject',
        signature: '', // Would be signed in production
        signer_public_key: ''
      };
    }

    return {
      id: this.generateId(),
      prompt_id: promptEvent.id,
      timestamp: Date.now(),
      decision: 'approve',
      signature: '',
      signer_public_key: ''
    };
  }

  private async executeAction(action: any): Promise<void> {
    const plugin = this.plugins.getPlugin(action.type);
    if (plugin) {
      await plugin.execute(action);
    } else {
      throw new Error(`No plugin for action type: ${action.type}`);
    }
  }

  private assessRisk(action: any): 'low' | 'medium' | 'high' | 'critical' {
    // Simple risk assessment
    if (action.type === 'file_delete' || action.command?.includes('rm')) {
      return 'high';
    }
    if (action.type === 'network') {
      return 'medium';
    }
    return 'low';
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  private generateNonce(): string {
    return Math.random().toString(36).substring(2);
  }
}