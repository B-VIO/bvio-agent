# bvio-agent

Open-source CLI agent for secure, approval-based automation with hooks and policy engine.

## Features

- **Hook Protocol**: Intercept and approve dangerous operations
- **Dry-Run Mode**: Preview actions without execution
- **Policy Engine**: Configurable allow/deny lists
- **MCP Bridge**: Compatible with Model Context Protocol
- **Multi-Model Support**: Works with Claude, GPT-4, local LLMs

## Installation

```bash
# From npm
npm install -g @b-vio/agent

# From source
git clone https://github.com/B-VIO/bvio-agent
cd bvio-agent
npm install
npm link
```

## Quick Start

```bash
# Interactive mode with approval prompts
bvio-agent run "organize my downloads folder"

# Dry-run mode (preview only)
bvio-agent plan "update all npm packages"

# With specific model
bvio-agent run --model claude-3 "refactor this code"

# With custom policy
bvio-agent run --policy strict.json "deploy to production"
```

## Hook Protocol

The agent emits structured events for approval:

```json
{
  "type": "prompt",
  "action": {
    "type": "shell",
    "command": "rm -rf node_modules",
    "risk_level": "medium"
  },
  "context": {
    "reason": "Cleaning dependencies before reinstall"
  }
}
```

## Policy Configuration

```json
{
  "allow": [
    { "type": "shell", "pattern": "^ls\\b" },
    { "type": "file_read", "path": "*.md" }
  ],
  "deny": [
    { "type": "shell", "pattern": "rm -rf /" },
    { "type": "network", "domain": "*.suspicious.com" }
  ],
  "require_approval": [
    { "type": "file_write" },
    { "type": "file_delete" }
  ]
}
```

## Integration

### With Violoop Desktop
The agent integrates seamlessly with Violoop Desktop for visual approval workflows.

### With Claude Code
Can be used as a drop-in replacement or alongside Claude Code CLI.

### With MCP Servers
Compatible with Model Context Protocol for tool extensibility.

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build
npm run build

# Development mode
npm run dev
```

## Security

- All dangerous operations require explicit approval
- Supports Ed25519 signature verification
- Audit trail of all actions
- Sandboxed execution environment

## License

MIT