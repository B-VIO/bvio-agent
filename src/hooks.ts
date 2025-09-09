import { EventEmitter } from 'events';

export interface Hook {
  name: string;
  type: 'before' | 'after' | 'error';
  handler: (context: any) => Promise<any> | any;
}

export class HookManager extends EventEmitter {
  private hooks: Map<string, Hook[]> = new Map();

  registerHook(eventName: string, hook: Hook): void {
    if (!this.hooks.has(eventName)) {
      this.hooks.set(eventName, []);
    }
    this.hooks.get(eventName)!.push(hook);
  }

  async executeHooks(eventName: string, context: any): Promise<any> {
    const eventHooks = this.hooks.get(eventName) || [];
    let result = context;

    for (const hook of eventHooks) {
      try {
        if (hook.type === 'before') {
          result = await hook.handler(result) || result;
        } else if (hook.type === 'after') {
          await hook.handler(result);
        }
      } catch (error) {
        if (hook.type === 'error') {
          await hook.handler({ error, context: result });
        } else {
          throw error;
        }
      }
    }

    return result;
  }

  // Standard hooks for agent operations
  async beforeAction(action: any): Promise<any> {
    return this.executeHooks('beforeAction', action);
  }

  async afterAction(result: any): Promise<void> {
    await this.executeHooks('afterAction', result);
  }

  async onError(error: any, context: any): Promise<void> {
    await this.executeHooks('error', { error, context });
  }
}