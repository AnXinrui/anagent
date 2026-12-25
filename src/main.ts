import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createOpenAiChatModel } from './llm/model.js';
import { createChatAgent } from './llm/agent.js';
import dotenv from 'dotenv';
import { openSession } from './memory/session.js';
import type { Session } from './core/types.js'

dotenv.config();

const model = createOpenAiChatModel({
    baseUrl: process.env.BASE_URL || 'https://api.deepseek.com/v1',
    apiKey: process.env.API_KEY || '',
    model: process.env.MODEL || 'deepseek-chat',
});

function printTrace(trace: readonly { kind: string; label: string; detail: string }[]) {
    console.log('--- trace ---');
    for (const item of trace) {
        console.log(`[${item.kind}] ${item.label}`);
        console.log(item.detail);
        console.log;
    }
}

const agent = createChatAgent(model);
const rl = readline.createInterface({ input: stdin, output: stdout });
console.log('开始对话，输入 exit 结束');

const session: Session = await openSession("default");

while (true) {
    const input = (await rl.question('你> ')).trim();
    if (!input) {
        continue;
    }
    if (input === 'exit') {
        break;
    }
    const result = await agent.chat(session, input);
    console.log(`助手> ${result.reply}`);
    // printTrace(result.trace);
}

rl.close()
