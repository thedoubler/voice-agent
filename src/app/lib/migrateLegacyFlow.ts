import type { SavedFlow, FlowNode, FlowEdge } from '../types/flow';

interface LegacyFlowStep {
  id: string;
  type: 'greeting' | 'question' | 'message';
  label: string;
  text: string;
  responseType?: 'free_text' | 'yes_no' | 'choice';
  choices?: string[];
}

interface LegacyFlowConfig {
  name?: string;
  language?: string;
  voice?: string;
  instructions?: string;
  steps?: LegacyFlowStep[];
  // Old legacy format
  questions?: string[];
  greeting?: string;
}

/**
 * Migrate a legacy phone-agent-config.json to a SavedFlow with visual nodes/edges.
 */
export function migrateLegacyFlow(config: LegacyFlowConfig, flowId: string): SavedFlow {
  const now = new Date().toISOString();
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];

  let steps: LegacyFlowStep[];

  // Handle both formats
  if (Array.isArray(config.steps)) {
    steps = config.steps;
  } else if (Array.isArray(config.questions)) {
    // Very old format: questions[] + greeting string
    steps = [];
    if (config.greeting) {
      steps.push({ id: 'greeting', type: 'greeting', label: 'Salutare', text: config.greeting });
    }
    config.questions.forEach((q, i) => {
      steps.push({ id: `q${i + 1}`, type: 'question', label: `Intrebare ${i + 1}`, text: q, responseType: 'free_text' });
    });
  } else {
    steps = [];
  }

  // Vertical spacing
  const Y_SPACING = 150;
  const X_CENTER = 300;
  let y = 0;

  // Start node
  const startId = 'start-1';
  nodes.push({
    id: startId,
    type: 'startNode',
    position: { x: X_CENTER, y },
    data: { nodeType: 'start', label: 'Start' },
  });
  y += Y_SPACING;

  let prevNodeId = startId;

  // Convert each step to a node
  for (const step of steps) {
    const nodeId = `migrated-${step.id}`;
    let nodeType: string;
    switch (step.type) {
      case 'greeting': nodeType = 'greetingNode'; break;
      case 'question': nodeType = 'questionNode'; break;
      case 'message': nodeType = 'messageNode'; break;
      default: nodeType = 'messageNode';
    }

    nodes.push({
      id: nodeId,
      type: nodeType,
      position: { x: X_CENTER, y },
      data: {
        nodeType: step.type as any,
        label: step.label,
        text: step.text,
        ...(step.responseType ? { responseType: step.responseType } : {}),
        ...(step.choices ? { choices: step.choices } : {}),
      },
    });

    edges.push({
      id: `e-${prevNodeId}-${nodeId}`,
      source: prevNodeId,
      target: nodeId,
    });

    prevNodeId = nodeId;
    y += Y_SPACING;
  }

  // End node
  const endId = 'end-1';
  nodes.push({
    id: endId,
    type: 'endNode',
    position: { x: X_CENTER, y },
    data: { nodeType: 'end', label: 'Sfarsit', text: 'La revedere!' },
  });

  edges.push({
    id: `e-${prevNodeId}-${endId}`,
    source: prevNodeId,
    target: endId,
  });

  return {
    id: flowId,
    name: config.name || 'Script Apel (migrat)',
    language: config.language || 'Romanian',
    voice: config.voice || 'alloy',
    instructions: config.instructions || '',
    nodes,
    edges,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}
