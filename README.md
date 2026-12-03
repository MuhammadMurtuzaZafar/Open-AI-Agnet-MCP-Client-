# OpenAI Agent MCP Client

A TypeScript-based client for interacting with Model Context Protocol (MCP) servers using OpenAI's Agents SDK. This client provides both CLI and interactive modes for querying MCP servers with persistent conversation memory.

## Overview

This project demonstrates how to:
- Connect to MCP servers (SSE transport)
- Build OpenAI agents that use MCP tools
- Maintain conversation history across multiple turns
- Support both single-query and interactive modes

## Prerequisites

- Node.js 18+ (for top-level await support)
- npm or yarn
- OpenAI API key ([get one here](https://platform.openai.com/api-keys))
- Access to an MCP server (SSE transport) or credentials if authentication is required

## Installation

```bash
git clone https://github.com/MuhammadMurtuzaZafar/Open-AI-Agent-MCP-Client.git
cd Open-AI-Agent-MCP-Client
npm install
```

### Build

```bash
npm run build
```

## Configuration

Create a `.env` file in the project root:

```env
# Required
OPENAI_API_KEY=sk-...

# MCP Server Configuration
MCP_SERVER_URL=https://your-mcp-server.com/sse
MCP_SERVER_NAME=Your Server Name

# Optional: Authentication headers
USER_EMAIL=user@example.com
AUTHORIZATION_TOKEN=your_auth_token_here
```

### Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `OPENAI_API_KEY` | OpenAI API key | ✅ | `sk-...` |
| `MCP_SERVER_URL` | MCP server SSE endpoint | ✅ | `https://mcp.example.com/sse` |
| `MCP_SERVER_NAME` | Display name for the server | ❌ | `My Server` |
| `USER_EMAIL` | Email header for requests (if needed) | ❌ | `user@example.com` |
| `AUTHORIZATION_TOKEN` | Bearer token for authentication | ❌ | `your_token` |

## Usage

### Single Query Mode

Run a single query and exit:

```bash
npm start "What tools are available?"
npm start "Generate a summary of recent items"
```

### Interactive Mode

Start an interactive chat session with persistent memory:

```bash
npm start
```

Then type your queries:
```
You: What tools do you have?
Assistant: [response with conversation context]

You: Can you use the previous tools to help me?
Assistant: [response remembering previous conversation]

You: exit
```

## Project Structure

```
Open-AI-Agent-MCP-Client/
├── src/
│   └── main.ts           # Main agent implementation
├── dist/                 # Compiled JavaScript (generated)
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── .env                  # Environment variables (create this)
└── README.md             # This file
```

## Architecture

### Key Components

**MemorySession**
- Stores conversation history in-process memory
- Automatically manages context across multiple turns
- Useful for development and testing

**MCPServerSSE**
- Connects to MCP servers using Server-Sent Events transport
- Note: SSE is deprecated in favor of Streamable HTTP; use `MCPServerStreamableHttp` for new implementations
- Caches tool list for performance

**Agent**
- Name and instructions for the AI model
- Connected to MCP server(s) for tool access
- Uses OpenAI's `run` function for inference

### Data Flow

```
User Input
    ↓
Agent (with MCP tools)
    ↓
MCP Server (via SSE)
    ↓
Tool Results
    ↓
OpenAI Model
    ↓
Response
    ↓
MemorySession (stores conversation)
```

## Customization

### Change the Agent Instructions

In `src/main.ts`, modify the `instructions` field:

```typescript
const agent = new Agent({
  name: 'My Custom Agent',
  instructions: 'You are a helpful assistant that...', // Customize here
  mcpServers: [mcpServer],
});
```

### Use OpenAI Conversations API for Persistent Storage

Replace `MemorySession` with `OpenAIConversationsSession`:

```typescript
import { OpenAIConversationsSession } from '@openai/agents';

const session = new OpenAIConversationsSession({
  conversationId: 'conv_123', // Optional: reuse existing conversation
});
```

### Connect Multiple MCP Servers

```typescript
import { connectMcpServers } from '@openai/agents';

const servers = [
  new MCPServerSSE({ url: 'https://server1.com/sse', name: 'Server 1' }),
  new MCPServerSSE({ url: 'https://server2.com/sse', name: 'Server 2' }),
];

const mcpServers = await connectMcpServers(servers, { connectInParallel: true });

const agent = new Agent({
  name: 'Multi-Server Agent',
  instructions: 'Use tools from multiple servers to answer questions.',
  mcpServers: mcpServers.active,
});
```

### Use Streamable HTTP Instead of SSE

For better performance and newer MCP implementations:

```typescript
import { MCPServerStreamableHttp } from '@openai/agents';

const mcpServer = new MCPServerStreamableHttp({
  url: process.env.MCP_SERVER_URL || '',
  name: 'Backend',
  requestInit: {
    headers: {
      'X-User-Email': process.env.USER_EMAIL || '',
      'Authorization': `Bearer ${process.env.AUTHORIZATION_TOKEN || ''}`,
    },
  },
});
```

### Filter Available Tools

```typescript
import { createMCPToolStaticFilter } from '@openai/agents';

const mcpServer = new MCPServerSSE({
  url: process.env.MCP_SERVER_URL || '',
  name: 'Backend',
  toolFilter: createMCPToolStaticFilter({
    allowed: ['safe_tool', 'read_only_tool'],
    blocked: ['delete_tool', 'admin_tool'],
  }),
  requestInit: { /* ... */ },
});
```

## Scripts

```bash
# Build TypeScript to JavaScript
npm run build

# Run in production
npm start [query]

# Build and run
npm run build && npm start
```

## API Reference

### MemorySession

Stores conversation history in process memory:

```typescript
const session = new MemorySession({
  sessionId: 'session-123', // Optional: stable identifier
  initialItems: [], // Optional: seed with existing history
});

// Get all items
const history = await session.getItems();

// Add items
await session.addItems(items);

// Remove last item
await session.popItem();

// Clear all
await session.clearSession();
```

### run() Options

```typescript
const result = await run(agent, userInput, {
  session: mySession, // Add conversation memory
  stream: true, // Stream responses (requires OpenAI Responses API)
});
```

## Troubleshooting

### "Cannot find module 'dist/main.js'"
Build the TypeScript first:
```bash
npm run build
```

### "Top-level 'await' expressions are only allowed..."
Update `tsconfig.json`:
```json
{
  "compilerOptions": {
    "module": "esnext",
    "target": "es2022"
  }
}
```

### MCP server connection fails
- Verify `MCP_SERVER_URL` in `.env`
- Check authentication headers (`USER_EMAIL`, `AUTHORIZATION_TOKEN`)
- Test server availability: `curl https://your-mcp-server.com/sse`

### Agent doesn't remember context
Ensure you're passing `{ session }` to the `run()` function in the `chat()` function.

## References

- [OpenAI Agents SDK](https://openai.github.io/openai-agents-js/)
- [MCP Documentation](https://modelcontextprotocol.io/)
- [MCP Guide - Agents SDK](https://openai.github.io/openai-agents-js/guides/mcp/)
- [Sessions Guide](https://openai.github.io/openai-agents-js/guides/sessions)
- [Node.js Readline API](https://nodejs.org/api/readline.html)

## License

MIT

## Contributing

Contributions welcome! Please feel free to submit issues and pull requests.
# Open-AI-Agnet-MCP-Client-
