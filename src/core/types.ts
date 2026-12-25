export type Role = 'system' | 'user' | 'assistant';

export type Message = {
    readonly role: Role;
    readonly content: string;
};

export type ChatModel = (messages: readonly Message[]) => Promise<string>;

export type TraceKind =
    | 'system'
    | 'final';

export type TraceEntry = {
    readonly kind: TraceKind;
    readonly label: string;
    readonly detail: string;
};

export function createTraceCollector() {
    const entries: TraceEntry[] = [];
    return {
        push(kind: TraceKind, label: string, detail: string) {
            entries.push({ kind, label, detail });
        },
        snapshot(): readonly TraceEntry[] {
            return [...entries];
        },
    };
}

export type AgentTurnResult = {
    readonly reply: string;
    readonly trace: readonly TraceEntry[];
};

export type Session = {
    sessionId: string;
    getMessages(): readonly Message[];
    append(...msgs: Message[]): Promise<void>;
}