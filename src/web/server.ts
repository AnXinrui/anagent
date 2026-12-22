import "dotenv/config";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { client } from "../agent/client";
import { runLoop } from "../agent/loop";
import { appendSession, loadSession } from "../storage/session";
import { registerDefaultTools } from "../tools/defaults";

const PORT = 3001;

type ChatRequest = {
  conversationId: string;
  message: string;
};

function sendJson(
  response: ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "http://localhost:5173",
    "Access-Control-Allow-Headers": "Content-Type",
  });

  response.end(JSON.stringify(data));
}

async function readRequestBody(
  request: IncomingMessage,
): Promise<string> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf-8");
}

async function handleChat(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const body = await readRequestBody(request);
  const data = JSON.parse(body) as ChatRequest;

  const conversationId = data.conversationId.trim();
  const message = data.message.trim();

  if (!conversationId || !message) {
    sendJson(response, 400, {
      error: "conversationId 和 message 不能为空",
    });
    return;
  }

  const history = await loadSession(conversationId);

  const userMessage = {
    role: "user" as const,
    content: message,
  };

  const messages = [...history, userMessage];

  const reply = await runLoop(client, messages);

  const assistantMessage = {
    role: "assistant" as const,
    content: reply,
  };

  await appendSession(conversationId, [
    userMessage,
    assistantMessage,
  ]);

  sendJson(response, 200, {
    message: assistantMessage,
  });
}

const server = createServer((request, response) => {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "http://localhost:5173",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    });
    response.end();
    return;
  }

  if (
    request.method === "POST" &&
    request.url === "/api/chat"
  ) {
    void handleChat(request, response).catch((error: unknown) => {
      console.error("处理对话请求失败", error);
      sendJson(response, 500, {
        error: "调用 Agent 失败",
      });
    });
    return;
  }

  sendJson(response, 404, {
    error: "接口不存在",
  });
});

registerDefaultTools();

server.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});