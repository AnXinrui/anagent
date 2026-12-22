import { useState } from "react";
import logo from "./assets/logo.svg";
import "./App.css";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

type Conversation = {
  id: number;
  title: string;
  messages: Message[]
};

const initialMessages: Message[] = [
  {
    id: 1,
    role: "user",
    content: "介绍一下这个项目",
  },
  {
    id: 2,
    role: "assistant",
    content:
      "这是一个基于 OpenAI 兼容接口的本地 Agent 项目，目前支持命令行对话、工具调用和会话保存。",
  },
];

const initialConversations: Conversation[] = [
  {
    id: 1,
    title: "介绍一下这个项目",
    messages: initialMessages,
  },
  {
    id: 2,
    title: "如何学习 Agent",
    messages: [],
  },
  {
    id: 3,
    title: "Node.js 和 Bun 的区别",
    messages: [],
  },
];

function App() {
  const [conversations, setConversations] = useState(initialConversations);
  const [input, setInput] = useState("");
  const [activeConversationId, setActiveConversationId] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  );

  const messages = activeConversation?.messages ?? [];

  function createConversation() {
    const newConversation = {
      id: Date.now(),
      title: "新对话",
      messages: [],
    };

    setConversations((current) => [newConversation, ...current]);
    setActiveConversationId(newConversation.id);
    setInput("");
  }

  function sendMessage() {
    const content = input.trim();

    if (!content || isGenerating) {
      return;
    }

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content,
    };

    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== activeConversationId) {
          return conversation;
        }

        return {
          ...conversation,
          messages: [...conversation.messages, userMessage],
        };
      }),
    );
    setInput("");
    setIsGenerating(true);

    window.setTimeout(() => {
      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: `这是模拟回复。你刚才输入的是：“${content}”`,
      };

      setConversations((current) =>
        current.map((conversation) => {
          if (conversation.id !== activeConversationId) {
            return conversation;
          }

          return {
            ...conversation,
            messages: [...conversation.messages, assistantMessage],
          };
        }),
      );
      setIsGenerating(false);
    }, 800);
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="logo">
            <img src={logo} alt="" className="logo-icon" />
            <span>anagent</span>
          </div>
          <div className="sidebar-actions">
            <button type="button" className="icon-button" aria-label="搜索" title="搜索">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16.5 16.5 20 20" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" className="icon-button" aria-label="收起侧栏" title="收起侧栏">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
                <path d="M9 4.5v15" />
              </svg>
            </button>
          </div>
        </div>

        <button className="new-chat-button" onClick={createConversation}>
          <span className="plus-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 8.5v7M8.5 12h7" strokeLinecap="round" />
            </svg>
          </span>
          New chat
        </button>

        <div className="conversation-list">
          <div className="section-title">Today</div>

          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              className={
                conversation.id === activeConversationId
                  ? "conversation active"
                  : "conversation"
              }
              onClick={() => setActiveConversationId(conversation.id)}
            >
              <span className="conversation-title">{conversation.title}</span>
              {conversation.id === activeConversationId && (
                <span className="conversation-more" aria-hidden="true">
                  ···
                </span>
              )}
            </button>
          ))}
        </div>
      </aside>

      <main className="chat">
        <header className="chat-header">
          <span>新手 Agent</span>
          <span className="model-label">本地会话</span>
        </header>

        <section className="message-list">
          <div className="message-list-inner">
            {messages.length === 0 ? (
              <div className="empty-state">
                <h1>有什么可以帮你？</h1>
                <p>从一个问题开始你的对话</p>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className={`message-row ${message.role}`}>
                  {/* <div className="message-avatar">
                  {message.role === "user" ? "你" : "AI"}
                </div> */}

                  <div className="message-bubble">{message.content}</div>
                </div>
              ))
            )}

            {isGenerating && (
              <div className="message-row assistant">
                <div className="message-avatar">AI</div>
                <div className="message-bubble thinking">正在思考...</div>
              </div>
            )}
          </div>
        </section>

        <section className="composer">
          <div className="composer-box">
            <textarea
              value={input}
              placeholder="Message anagent"
              rows={2}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
            />

            <div className="composer-toolbar">
              <div className="composer-toolbar-left" />

              <div className="composer-toolbar-right">
                <button
                  type="button"
                  className="attach-button"
                  aria-label="上传附件"
                  title="上传附件"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      d="M16.5 7.5v7.25a4.5 4.5 0 0 1-9 0V6.75a3 3 0 0 1 6 0v7.5a1.5 1.5 0 0 1-3 0V7.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <button
                  type="button"
                  className="send-button"
                  onClick={sendMessage}
                  disabled={isGenerating || !input.trim()}
                  aria-label="发送"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path
                      d="M12 19V5M6.5 10.5 12 5l5.5 5.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="composer-tip">
            Enter 发送，Shift + Enter 换行
          </div>
        </section>
      </main>
    </div >
  );
}

export default App;