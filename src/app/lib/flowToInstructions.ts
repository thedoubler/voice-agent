import type { FlowNode, FlowEdge } from '../types/flow';

export interface FlowExecutionConfig {
  instructions: string;
  questions: string[];
  greeting: string;
  voice: string;
}

/**
 * Convert a visual flow graph into agent instructions for the OpenAI Realtime API.
 * Traverses the graph BFS from the start node and generates a conversational script.
 */
export function convertFlowToAgentConfig(
  nodes: FlowNode[],
  edges: FlowEdge[],
  baseInstructions: string,
  voice: string,
): FlowExecutionConfig {
  const startNode = nodes.find(n => n.data.nodeType === 'start');
  if (!startNode) {
    return { instructions: baseInstructions, questions: [], greeting: '', voice };
  }

  // Build adjacency map
  const adjacency = new Map<string, { target: string; sourceHandle?: string | null }[]>();
  for (const edge of edges) {
    if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
    adjacency.get(edge.source)!.push({ target: edge.target, sourceHandle: edge.sourceHandle });
  }

  const nodeMap = new Map<string, FlowNode>();
  for (const node of nodes) nodeMap.set(node.id, node);

  // BFS traversal
  let greeting = '';
  const questions: string[] = [];
  const scriptLines: string[] = [];
  const visited = new Set<string>();
  const queue: string[] = [startNode.id];
  let stepNum = 0;

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const node = nodeMap.get(currentId);
    if (!node) continue;

    const outgoing = adjacency.get(currentId) || [];

    switch (node.data.nodeType) {
      case 'start':
        // Just follow to next
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'greeting':
        greeting = node.data.text || '';
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'question': {
        stepNum++;
        questions.push(node.data.text || '');
        let line = `${stepNum}. ASK: "${node.data.text || ''}"`;
        if (node.data.responseType === 'yes_no') {
          line += ' (expect yes/no answer)';
          // Handle branching: yes/no paths
          const yesEdge = outgoing.find(e => e.sourceHandle === 'yes');
          const noEdge = outgoing.find(e => e.sourceHandle === 'no');
          if (yesEdge || noEdge) {
            line += '\n   - After the caller responds, follow the appropriate branch:';
            if (yesEdge) {
              const yesNode = nodeMap.get(yesEdge.target);
              if (yesNode) {
                line += `\n     If YES → continue with "${yesNode.data.text || yesNode.data.label}"`;
                queue.push(yesEdge.target);
              }
            }
            if (noEdge) {
              const noNode = nodeMap.get(noEdge.target);
              if (noNode) {
                line += `\n     If NO → continue with "${noNode.data.text || noNode.data.label}"`;
                queue.push(noEdge.target);
              }
            }
          } else {
            for (const e of outgoing) queue.push(e.target);
          }
        } else if (node.data.responseType === 'choice' && node.data.choices?.length) {
          line += ` (choices: ${node.data.choices.join(', ')})`;
          for (const e of outgoing) queue.push(e.target);
        } else {
          for (const e of outgoing) queue.push(e.target);
        }
        scriptLines.push(line);
        break;
      }

      case 'message':
        stepNum++;
        scriptLines.push(`${stepNum}. SAY: "${node.data.text || ''}"`);
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'condition': {
        stepNum++;
        const variable = node.data.variable || 'raspuns';
        const operator = node.data.operator || 'equals';
        const value = node.data.value || '';
        const opLabel = operator === 'contains' ? 'contine' : operator === 'not_equals' ? 'nu este' : 'este';
        let line = `${stepNum}. CHECK: If ${variable} ${opLabel} "${value}":`;

        const trueEdge = outgoing.find(e => e.sourceHandle === 'true');
        const falseEdge = outgoing.find(e => e.sourceHandle === 'false');

        if (trueEdge) {
          const trueNode = nodeMap.get(trueEdge.target);
          if (trueNode) {
            line += `\n     TRUE → continue with "${trueNode.data.text || trueNode.data.label}"`;
            queue.push(trueEdge.target);
          }
        }
        if (falseEdge) {
          const falseNode = nodeMap.get(falseEdge.target);
          if (falseNode) {
            line += `\n     FALSE → continue with "${falseNode.data.text || falseNode.data.label}"`;
            queue.push(falseEdge.target);
          }
        }
        // If no handles, follow all
        if (!trueEdge && !falseEdge) {
          for (const e of outgoing) queue.push(e.target);
        }

        scriptLines.push(line);
        break;
      }

      case 'end':
        if (node.data.text) {
          stepNum++;
          scriptLines.push(`${stepNum}. END: Say "${node.data.text}" and end the conversation.`);
        }
        break;
    }
  }

  // Build full instructions
  let fullInstructions = baseInstructions;

  if (greeting) {
    fullInstructions = `When the call connects, greet the caller with: "${greeting}"\n\n${fullInstructions}`;
  }

  if (scriptLines.length > 0) {
    fullInstructions += '\n\nConversation script (follow this order):\n' + scriptLines.join('\n');
  }

  if (questions.length > 0) {
    fullInstructions += `\n\nIMPORTANT: You must ask the above questions in order and wait for the caller's response before moving to the next question.\n\nCRITICAL: After the caller answers each question, you MUST call the "record_answer" tool to save their response before moving to the next question. Pass the question_index (0-based), the question text, and a clear summary of the caller's answer.`;
  }

  return {
    instructions: fullInstructions,
    questions,
    greeting,
    voice,
  };
}
