/**
 * Interfaz mínima con el proveedor de IA. El resto del módulo no conoce a OpenAI:
 * cambiar de proveedor (o simularlo en los tests) es implementar esta interfaz.
 */

/** JSON Schema de los parámetros de una herramienta (modo estricto: todo requerido). */
export type JsonSchema = Record<string, unknown>;

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: JsonSchema;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ToolCall {
  name: string;
  /** Argumentos tal como los envió el modelo (JSON en texto). */
  arguments: string;
}

export interface LlmRunInput {
  system: string;
  messages: ChatMessage[];
  tools: ToolDefinition[];
  /** Ejecuta una herramienta y devuelve el resultado (JSON en texto) para el modelo. */
  executeTool: (call: ToolCall) => Promise<string>;
  maxOutputTokens: number;
  /** Tope de vueltas modelo → herramientas, para que una conversación no se alargue sin fin. */
  maxToolRounds: number;
}

export interface LlmRunResult {
  text: string;
  usage: { inputTokens: number; outputTokens: number };
}

export interface LlmProvider {
  readonly model: string;
  run(input: LlmRunInput): Promise<LlmRunResult>;
}

/** Token de inyección. `null` cuando no hay clave configurada. */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
