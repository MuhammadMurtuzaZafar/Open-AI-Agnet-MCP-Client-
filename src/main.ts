import 'dotenv/config';
import { Agent, run, MCPServerSSE, MemorySession } from '@openai/agents';
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const session = new MemorySession();
let mcpServer: MCPServerSSE;

async function initMcpServer() {
  mcpServer = new MCPServerSSE({
    url: process.env.CPM_MCP_URL || '',
    name: 'Backend',
    cacheToolsList: true,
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
  const agent = new Agent({
    name: 'MCP Assistant',
    instructions: 'Use MCP tools to answer user questions. Remember the context from previous conversations.',
    mcpServers: [mcpServer],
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