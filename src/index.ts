// Main exports for the bvio-agent library
export { Agent, AgentOptions } from './agent';
export { PolicyEngine, PolicyConfig, PolicyRule, PolicyResult } from './policy';
export { HookManager, Hook } from './hooks';
export { PluginManager, Plugin } from './plugins';

// Re-export protocol types
export * from '@b-vio/violoop-protocol';