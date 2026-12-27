export const PUBLIC_CHAT_PATH = "https://elo-conversa-visitante-cp176.onrender.com/api/elo/conversa-publica";
export const VISITOR_HISTORY_LIMIT = 8;
export const VISITOR_MESSAGE_LIMIT = 600;
export const VISITOR_ANSWER_LIMIT = 2600;

export function isVisitorHistory(value) {
  return Array.isArray(value) && value.length <= VISITOR_HISTORY_LIMIT &&
    value.length % 2 === 0 && value.every((turn, position) => {
      const isVisitor = position % 2 === 0;
      return turn && typeof turn === "object" &&
        Object.keys(turn).length === 2 && turn.role === (isVisitor ? "user" : "assistant") &&
        typeof turn.content === "string" && Boolean(turn.content.trim()) &&
        turn.content.length <= (isVisitor ? VISITOR_MESSAGE_LIMIT : VISITOR_ANSWER_LIMIT);
    });
}
