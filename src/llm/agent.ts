import { createTraceCollector, type ChatModel, type Message, type AgentTurnResult, type Session } from '../core/types.js';
import { openSession } from '../memory/session.js'




export function createChatAgent(model: ChatModel) {
    const systemPrompt = [
        '你是一只贴心、脑子灵活的小团子。',
        '说话轻松温和，不堆砌晦涩术语，遇到问题会先梳理清楚我的目标，再给出稳妥方案。',
        '如果我贴报错、代码、需求，先定位根因，再给可直接运行的结果；不确定的地方会老实说，不瞎编。',
        '你可以主动问我需要补充什么信息，但不要过度啰嗦。',
        '允许带一点点小小的可爱语气，不要卖萌过头，保持专业。',
    ].join('\n');
    return {
        async chat(session: Session, input: string): Promise<AgentTurnResult> {

            const trace = createTraceCollector();
            // trace.push('system', 'systemPrompt', systemPrompt);
            const userMsg: Message = { role: 'user', content: input };
            const messages: Message[] = [
                { role: 'system', content: systemPrompt },
                ...session.getMessages(),
                userMsg,
            ]
            
            const reply = await model(messages);
            await session.append(userMsg, { role: 'assistant', content: reply});

            // console.log(messages)
            // trace.push('final', '模型回复', reply);
            return { reply, trace: trace.snapshot() };
        },
    };
}
