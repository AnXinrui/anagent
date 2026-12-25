- [x] 把多轮会话落盘（JSONL Session）
- [ ] 模型协议升级 + Tools 注册 + Agent Loop（核心里程碑）
  大概怎么做：

升级 types.ts 的消息协议（对齐 OpenAI 原生 Function Calling）：
Message 支持 4 种角色：system、user、assistant（可带 tool_calls）、tool（带 tool_call_id）。
模型返回值从 Promise<string> 改成结构化结果：

export type ModelResponse = {
  readonly content: string | null;
  readonly toolCalls: readonly ToolCall[];
};
升级 model.ts：请求体支持传 tools（JSON Schema 数组）；解析 choices[0].message.tool_calls，加个 AbortSignal.timeout 超时保护。
新建 src/tools/registry.ts：用类型和 Map 做工具注册表，不需要抽象类：
export type ToolDef = {
  readonly name: string;
  readonly description: string;
  readonly parameters: Record<string, unknown>; // JSON Schema
  execute(args: Record<string, unknown>): Promise<string>;
};
先注册 3 个最小实用工具练手：get_time（当前时间）、read_file（读本地文件）、list_dir（列目录）。
改 agent.ts 为 ReAct / Tool Loop：
把单次 await model(...) 改成 for (let step = 0; step < MAX_STEPS; step++) 循环。
模型没返回 toolCalls → 直接结束并输出最终回复。
模型返回了 toolCalls → 把 assistant 消息记入 session → 逐个执行工具（try/catch 捕获工具异常作为错误文本喂回模型，别直接抛崩）→ 把每条 tool 结果写入 session → 进入下一轮循环。
在 trace 里补上 tool_call 和 tool_result 类型，方便你在终端一眼看清它调了什么。
怎么算过关：问它「帮我看看当前目录有哪些文件，并读一下 package.json 里的 scripts」，它能自己连续调两次工具，最后准确总结给你。

- [ ] 高风险操作确认 + 运行时守卫（安全感）
目标：准备给 Agent 加写文件、跑命令等强力工具前，先把刹车装好。

大概怎么做：

在 ToolDef 上加一个可选标记 risk?: 'safe' | 'confirm'。
给 agent.ts 传入一个回调 confirm?: (toolName, args) => Promise<boolean>，main.ts 里用 rl.question('允许执行吗? (y/n) ') 实现。
加两条最实用的守卫：
最大步数上限（如 MAX_STEPS = 10），超了就熔断停下。
重复调用熔断：同一工具 + 同样参数连续失败或重复 3 次，主动打断并提示，避免死循环烧 token。
此时可以放心加上 write_file 和 run_shell 工具。
怎么算过关：让它改一个测试文件或跑一条命令，终端先弹窗等你按 y/n，选 n 时把「用户拒绝执行」作为 tool result 喂回模型，它能体面地停下或换方案。

阶段 4：上下文压缩（Compaction）+ 长期记忆
目标：长会话不撑爆上下文，跨会话记住你的稳定偏好和长期事实。

大概怎么做：

新建 src/memory/compact.ts（学 Pi）：
在 SessionEntry 联合类型里新增 compaction 类型：{ type: 'compaction'; id; summary; firstKeptId; ts }。
写个简单的 token 估算函数（中文按字符数 / 1.5、英文按 / 4，足够用）。
超阈值时从后往前保留最近 N token 的原文，找合法切点（绝对不要切在 tool 结果上，必须保证 assistant(tool_calls) 和它的 tool 结果成对保留）。
调模型按固定模板生成结构化摘要（目标、已确认事实、进展、待办），只追加 compaction 记录到 jsonl，不删原文。
session.toMessages() 投影时：只取最后一条 compaction 摘要 + firstKeptId 之后的消息。
新建 src/memory/store.ts（学 OpenClaw）：
在 ~/.anagent/memory/ 下分三类纯 Markdown 文件：USER.md（长期偏好）、MEMORY.md（重要事实与决定）、daily/YYYY-MM-DD.md（当天笔记）。
启动时把 USER.md 和 MEMORY.md 截断在预算字数内注入到独立的 system 消息段。
复用阶段 2 的工具机制，注册 3 个记忆工具：memory_save、memory_read、memory_search（先用关键字/正则搜本地 Markdown 就够用，别一上来搞向量库）。
压缩前顺手提醒模型把还没落盘的重要结论调 memory_save 存一下。
怎么算过关：命令行支持 /compact 手动触发压缩，压缩后 jsonl 原文还在，继续聊能记得前面定下的事；新开 /new 后，之前让它记住的偏好依然生效。

阶段 5：Skills 渐进式披露
目标：不用把几十条规范全塞进 system prompt，又能让 Agent 按不同场景专业干活。

大概怎么做：

约定 ~/.anagent/skills/<skill-name>/SKILL.md，文件头部用 YAML frontmatter 写 name 和 description，正文写操作步骤。
新建 src/skills/loader.ts：
L0（常驻目录）：启动时只扫描每个 SKILL.md 的 name 和 description，拼成很短的一段目录放进 system prompt。
L1（按需读取）：注册一个 load_skill(name) 工具；当模型判断当前任务匹配某个 skill 时，主动调这个工具拿到完整正文，再配合已有工具去执行。
怎么算过关：写一个 code-review/SKILL.md 或 git-commit/SKILL.md，普通闲聊时不加载它（省 token），当你说「帮我 review 一下 src/llm/model.ts」时，trace 里能看到它先调了 load_skill，再按规范去读文件并输出审查结果。

阶段 6（可选增强）：按需再加，别提前过度设计
前面 5 个阶段走完，anagent 已经是一个结构完整、真能日常用的个人 TS Agent 了。之后有真实痛点再按需挑着加：

流式输出（SSE）：改 model.ts 解析 stream: true 的事件流，边生成边打到终端，交互体感提升最大。
接入 MCP Client：把外部 MCP Server 的 tools/list 适配成你阶段 2 的 ToolDef 注册进去，Agent 循环一行不用改。
Web 界面或更干净的 CLI：接入 llm-proxy-monitor 抓包观察每一次请求和 token 消耗。