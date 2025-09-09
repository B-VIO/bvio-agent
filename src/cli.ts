#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { Agent } from './agent';
import { PolicyEngine } from './policy';
import { version } from '../package.json';

const program = new Command();

program
  .name('bvio-agent')
  .description('Secure automation agent with approval hooks')
  .version(version);

program
  .command('run <prompt>')
  .description('Execute an automation task')
  .option('-m, --model <model>', 'AI model to use', 'claude-3')
  .option('-p, --policy <file>', 'Policy file path')
  .option('--no-approval', 'Skip approval prompts (dangerous!)')
  .action(async (prompt: string, options: any) => {
    const agent = new Agent({
      model: options.model,
      policyFile: options.policy,
      requireApproval: options.approval
    });

    try {
      await agent.run(prompt);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

program
  .command('plan <prompt>')
  .description('Preview actions without execution (dry-run)')
  .option('-m, --model <model>', 'AI model to use', 'claude-3')
  .action(async (prompt: string, options: any) => {
    const agent = new Agent({
      model: options.model,
      dryRun: true
    });

    try {
      const plan = await agent.plan(prompt);
      console.log(chalk.cyan('Execution Plan:'));
      console.log(plan);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

program
  .command('policy')
  .description('Manage security policies')
  .option('-l, --list', 'List current policy rules')
  .option('-v, --validate <file>', 'Validate policy file')
  .action(async (options: any) => {
    const policy = new PolicyEngine();
    
    if (options.list) {
      const rules = await policy.listRules();
      console.log(chalk.cyan('Current Policy Rules:'));
      console.log(JSON.stringify(rules, null, 2));
    }
    
    if (options.validate) {
      const isValid = await policy.validateFile(options.validate);
      if (isValid) {
        console.log(chalk.green('✓ Policy file is valid'));
      } else {
        console.log(chalk.red('✗ Policy file is invalid'));
        process.exit(1);
      }
    }
  });

program
  .command('hooks')
  .description('Test hook integration')
  .action(async () => {
    console.log(chalk.cyan('Testing hook protocol...'));
    // Emit test prompt event
    const testEvent = {
      type: 'prompt',
      action: {
        type: 'shell',
        command: 'echo "Test command"',
        risk_level: 'low'
      }
    };
    console.log(JSON.stringify(testEvent, null, 2));
  });

program.parse(process.argv);