import type { Message } from '../core/types.js';

export function createOpenAiChatModel(config: {
    baseUrl: string;
    apiKey: string;
    model: string;
}) {
    const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;

    return async (messages: readonly Message[]): Promise<string> => {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({
                model: config.model,
                messages,
            }),
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error('模型调用失败 HTTP ' + res.status + ': ' + text);
        }
        const rep = await res.json();
        const content = rep.choices?.[0]?.message?.content;
        return typeof content === 'string' ? content : '';
    };
}
