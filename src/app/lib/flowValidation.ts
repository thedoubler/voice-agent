import type { FlowNode, FlowEdge } from '../types/flow';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate a flow graph for correctness.
 */
export function validateFlow(nodes: FlowNode[], edges: FlowEdge[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Must have exactly one start node
  const startNodes = nodes.filter(n => n.data.nodeType === 'start');
  if (startNodes.length === 0) {
    errors.push('Flow-ul trebuie sa aiba un nod Start.');
  } else if (startNodes.length > 1) {
    errors.push('Flow-ul poate avea un singur nod Start.');
  }

  // 2. Must have at least one end node
  const endNodes = nodes.filter(n => n.data.nodeType === 'end');
  if (endNodes.length === 0) {
    errors.push('Flow-ul trebuie sa aiba cel putin un nod Sfarsit.');
  }

  // 3. All nodes reachable from start
  if (startNodes.length === 1) {
    const reachable = new Set<string>();
    const queue = [startNodes[0].id];
    const adjacency = new Map<string, string[]>();

    for (const edge of edges) {
      if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
      adjacency.get(edge.source)!.push(edge.target);
    }

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (reachable.has(current)) continue;
      reachable.add(current);
      const neighbors = adjacency.get(current) || [];
      for (const n of neighbors) {
        if (!reachable.has(n)) queue.push(n);
      }
    }

    const unreachable = nodes.filter(n => !reachable.has(n.id));
    if (unreachable.length > 0) {
      warnings.push(`Noduri inaccesibile din Start: ${unreachable.map(n => n.data.label).join(', ')}`);
    }

    // 4. All paths from start reach an end node
    const nodesReachingEnd = new Set<string>();
    const reverseAdj = new Map<string, string[]>();
    for (const edge of edges) {
      if (!reverseAdj.has(edge.target)) reverseAdj.set(edge.target, []);
      reverseAdj.get(edge.target)!.push(edge.source);
    }

    const endQueue = endNodes.map(n => n.id);
    while (endQueue.length > 0) {
      const current = endQueue.shift()!;
      if (nodesReachingEnd.has(current)) continue;
      nodesReachingEnd.add(current);
      const parents = reverseAdj.get(current) || [];
      for (const p of parents) {
        if (!nodesReachingEnd.has(p)) endQueue.push(p);
      }
    }

    const deadEnds = nodes.filter(n =>
      reachable.has(n.id) &&
      !nodesReachingEnd.has(n.id) &&
      n.data.nodeType !== 'end'
    );
    if (deadEnds.length > 0) {
      warnings.push(`Noduri fara cale catre Sfarsit: ${deadEnds.map(n => n.data.label).join(', ')}`);
    }
  }

  // 5. Cycle detection (DFS)
  if (startNodes.length === 1) {
    const adjacency = new Map<string, string[]>();
    for (const edge of edges) {
      if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
      adjacency.get(edge.source)!.push(edge.target);
    }

    const visited = new Set<string>();
    const inStack = new Set<string>();
    let hasCycle = false;

    function dfs(nodeId: string) {
      if (inStack.has(nodeId)) { hasCycle = true; return; }
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      inStack.add(nodeId);
      for (const neighbor of adjacency.get(nodeId) || []) {
        dfs(neighbor);
        if (hasCycle) return;
      }
      inStack.delete(nodeId);
    }

    dfs(startNodes[0].id);
    if (hasCycle) {
      errors.push('Flow-ul contine cicluri. Eliminati conexiunile circulare.');
    }
  }

  // 6. Nodes without connections
  const connectedNodes = new Set<string>();
  for (const edge of edges) {
    connectedNodes.add(edge.source);
    connectedNodes.add(edge.target);
  }
  const disconnected = nodes.filter(n => !connectedNodes.has(n.id));
  if (disconnected.length > 0) {
    warnings.push(`Noduri deconectate: ${disconnected.map(n => n.data.label).join(', ')}`);
  }

  // 7. Question/condition nodes should have appropriate outputs
  for (const node of nodes) {
    if (node.data.nodeType === 'question' && node.data.responseType === 'yes_no') {
      const outEdges = edges.filter(e => e.source === node.id);
      if (outEdges.length < 2) {
        warnings.push(`Intrebarea "${node.data.label}" (Da/Nu) ar trebui sa aiba 2 iesiri.`);
      }
    }
    if (node.data.nodeType === 'condition') {
      const outEdges = edges.filter(e => e.source === node.id);
      if (outEdges.length < 2) {
        warnings.push(`Conditia "${node.data.label}" ar trebui sa aiba 2 iesiri (true/false).`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
