import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';

const execAsync = promisify(exec);

export interface Plugin {
  name: string;
  type: string;
  execute(action: any): Promise<any>;
}

export class PluginManager {
  private plugins: Map<string, Plugin> = new Map();

  constructor() {
    this.loadBuiltinPlugins();
  }

  private loadBuiltinPlugins(): void {
    // Shell plugin
    this.registerPlugin({
      name: 'shell',
      type: 'shell',
      execute: async (action) => {
        const { stdout, stderr } = await execAsync(action.command);
        return { stdout, stderr };
      }
    });

    // File read plugin
    this.registerPlugin({
      name: 'file_read',
      type: 'file_read',
      execute: async (action) => {
        const content = await fs.readFile(action.path, 'utf-8');
        return { content };
      }
    });

    // File write plugin
    this.registerPlugin({
      name: 'file_write',
      type: 'file_write',
      execute: async (action) => {
        await fs.writeFile(action.path, action.content);
        return { success: true };
      }
    });

    // File delete plugin
    this.registerPlugin({
      name: 'file_delete',
      type: 'file_delete',
      execute: async (action) => {
        await fs.unlink(action.path);
        return { success: true };
      }
    });

    // Network plugin (basic fetch)
    this.registerPlugin({
      name: 'network',
      type: 'network',
      execute: async (action) => {
        const response = await fetch(action.url, {
          method: action.method || 'GET',
          headers: action.headers,
          body: action.body
        });
        const data = await response.text();
        return { status: response.status, data };
      }
    });
  }

  registerPlugin(plugin: Plugin): void {
    this.plugins.set(plugin.type, plugin);
  }

  getPlugin(type: string): Plugin | undefined {
    return this.plugins.get(type);
  }

  listPlugins(): string[] {
    return Array.from(this.plugins.keys());
  }
}