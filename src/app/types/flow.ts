import type { Node, Edge } from '@xyflow/react';

// --- Node types ---

export type FlowNodeType = 'start' | 'greeting' | 'question' | 'message' | 'condition' | 'end';

export interface FlowNodeData {
  nodeType: FlowNodeType;
  label: string;
  text?: string;
  responseType?: 'free_text' | 'yes_no' | 'choice';
  choices?: string[];
  variableName?: string;
  variable?: string;
  operator?: 'equals' | 'contains' | 'not_equals';
  value?: string;
}

export type FlowNode = Node<FlowNodeData, string>;

// --- Edge types ---

export interface FlowEdgeData {
  conditionLabel?: string;
}

export type FlowEdge = Edge<FlowEdgeData>;

// --- Saved flow ---

export interface SavedFlow {
  id: string;
  name: string;
  language: string;
  voice: string;
  instructions: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// --- Node type registry for React Flow ---

export const NODE_TYPE_MAP: Record<FlowNodeType, string> = {
  start: 'startNode',
  greeting: 'greetingNode',
  question: 'questionNode',
  message: 'messageNode',
  condition: 'conditionNode',
  end: 'endNode',
};

// --- Default new flow template ---

export function createDefaultFlow(id: string, name: string): SavedFlow {
  const now = new Date().toISOString();
  return {
    id,
    name,
    language: 'Romanian',
    voice: 'alloy',
    instructions: `You are a phone assistant. Speak Romanian.
- Be short
- Keep ALL responses to 1-2 short sentences maximum
- Be direct and to the point, no filler words
- Never repeat what the caller said back to them
- Answer questions briefly, then move on
- Do not over-explain or give long lists unless explicitly asked`,
    nodes: [
      {
        id: 'start-1',
        type: 'startNode',
        position: { x: 300, y: 0 },
        data: { nodeType: 'start', label: 'Start' },
      },
      {
        id: 'greeting-1',
        type: 'greetingNode',
        position: { x: 300, y: 150 },
        data: { nodeType: 'greeting', label: 'Salutare', text: 'Buna ziua!' },
      },
      {
        id: 'end-1',
        type: 'endNode',
        position: { x: 300, y: 300 },
        data: { nodeType: 'end', label: 'Sfarsit', text: 'La revedere!' },
      },
    ],
    edges: [
      { id: 'e-start-greeting', source: 'start-1', target: 'greeting-1' },
      { id: 'e-greeting-end', source: 'greeting-1', target: 'end-1' },
    ],
    isActive: false,
    createdAt: now,
    updatedAt: now,
  };
}

// --- Voice options (shared) ---

export const VOICE_OPTIONS = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse'];
