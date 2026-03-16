import 'dotenv/config';
import { Agent, run, MCPServerSSE, MemorySession, createMCPToolStaticFilter } from '@openai/agents';
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const session = new MemorySession({ sessionId: process.env.USER_EMAIL || 'generic'  });
let mcpServer: MCPServerSSE;

async function initMcpServer() {
  mcpServer = new MCPServerSSE({
    url: process.env.CPM_MCP_URL || '',
    name: 'Backend',
    cacheToolsList: true,
    toolFilter: process.env.ALLOWED_TOOLS
      ? createMCPToolStaticFilter({
          allowed: process.env.ALLOWED_TOOLS.split(',').map(t => t.trim()),
        })
      : undefined,
    requestInit: {
      headers: {
        'X-User-Email': process.env.USER_EMAIL || '',
        'Authorization': `Bearer ${process.env.AUTHORIZATION_TOKEN || ''}`,
      },
    },
  });
  await mcpServer.connect();
}

async function chat(userInput: string) {
  // Trim history to last 8 items (~4 turns) to reduce token usage and API costs
  const history = await session.getItems();
  if (history.length > 8) {
    const recentHistory = history.slice(-8);
    await session.clearSession();
    await session.addItems(recentHistory);
  }

  const agent = new Agent({
    name: 'MCP Assistant',
    instructions: 'Use MCP tools to answer questions.',
    mcpServers: [mcpServer],
    model: 'gpt-4o-mini',
  });

  const result = await run(agent, userInput, { session });
  return result.finalOutput ?? result;
}

async function main() {
  // If prompt provided as CLI arg, run it and exit
  const cliPrompt = process.argv.slice(2).join(' ');
  if (cliPrompt) {
    await initMcpServer();
    try {
      const result = await chat(cliPrompt);
      console.log(result);
    } finally {
      await mcpServer.close();
    }
    return;
  }

  // Interactive mode
  await initMcpServer();
  const rl = readline.createInterface({ input: stdin, output: stdout });
  console.log('MCP Assistant (type "exit" to quit)');

  try {
    while (true) {
      const userInput = await rl.question('You: ');
      if (userInput.toLowerCase() === 'exit') break;

      const result = await chat(userInput);
      console.log(`\nAssistant: ${result}\n`);
    }
  } finally {
    rl.close();
    await mcpServer.close();
  }
}

main().catch(console.error);