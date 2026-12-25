import * as path from "path";
import * as fs from "fs/promises";
import type { Message, Session } from "../core/types.js";

const SESSION_ROOT = path.resolve(process.cwd(), '.anagent', 'session');

async function ensureDir() {
    await fs.mkdir(SESSION_ROOT, { recursive: true })
}

function getSessionPath(sessionId: string) {
    return path.join(SESSION_ROOT, `${sessionId}.jsonl`)
}

async function addSession(sessionId: string, msgs: Message[]) {
    await ensureDir();
    const filePath = getSessionPath(sessionId);
    const text = msgs.map((m) => JSON.stringify(m) + '\n').join('');
    await fs.appendFile(filePath, text, 'utf-8'); // 先落盘成功        
}

async function loadSession(sessionId: string): Promise<Message[]> {
    const filePath = getSessionPath(sessionId);
    try {
        const text = await fs.readFile(filePath, "utf8");
        const lines = text.split("\n").filter(Boolean);
        return lines.map((line) => JSON.parse(line) as Message);
    } catch (err: any) {
        // 文件不存在返回空数组
        if (err.code === "ENOENT") return [];
        throw err;

    }
}

export async function openSession(sessionId: string): Promise<Session> {
    const history: Message[] = await loadSession(sessionId);
    
    return {
        sessionId: sessionId,
        getMessages(): readonly Message[] {
            return history;
        },
        async append(...msgs: Message[]) {
            await addSession(sessionId, msgs);
            history.push(...msgs)
        }
    }
}