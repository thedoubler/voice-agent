"use client";

import React, { useCallback, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type OnConnect,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import StartNode from './nodes/StartNode';
import GreetingNode from './nodes/GreetingNode';
import QuestionNode from './nodes/QuestionNode';
import MessageNode from './nodes/MessageNode';
import ConditionNode from './nodes/ConditionNode';
import EndNode from './nodes/EndNode';

import type { FlowNode, FlowEdge, FlowNodeType, FlowNodeData } from '@/app/types/flow';
import { NODE_TYPE_MAP } from '@/app/types/flow';

const nodeTypes = {
  startNode: StartNode,
  greetingNode: GreetingNode,
  questionNode: QuestionNode,
  messageNode: MessageNode,
  conditionNode: ConditionNode,
  endNode: EndNode,
};

interface FlowCanvasProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  onNodesChange: ReturnType<typeof useNodesState>[2];
  onEdgesChange: ReturnType<typeof useEdgesState>[2];
  setNodes: ReturnType<typeof useNodesState>[1];
  setEdges: ReturnType<typeof useEdgesState>[1];
  onNodeSelect: (node: FlowNode | null) => void;
}

export default function FlowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  setNodes,
  setEdges,
  onNodeSelect,
}: FlowCanvasProps) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);

  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      setEdges((eds: FlowEdge[]) =>
        addEdge(
          {
            ...params,
            style: { strokeWidth: 2, stroke: '#94a3b8' },
            animated: false,
          },
          eds,
        ),
      );
    },
    [setEdges],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const nodeType = event.dataTransfer.getData('application/reactflow-nodetype') as FlowNodeType;
      if (!nodeType || !NODE_TYPE_MAP[nodeType]) return;

      const rfInstance = reactFlowInstance.current;
      if (!rfInstance || !reactFlowWrapper.current) return;

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = rfInstance.screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newId = `${nodeType}-${Date.now()}`;
      const defaultData: FlowNodeData = {
        nodeType,
        label:
          nodeType === 'greeting'
            ? 'Salutare'
            : nodeType === 'question'
              ? 'Intrebare noua'
              : nodeType === 'message'
                ? 'Mesaj nou'
                : nodeType === 'condition'
                  ? 'Conditie noua'
                  : nodeType === 'end'
                    ? 'Sfarsit'
                    : nodeType,
        text: '',
        ...(nodeType === 'question' ? { responseType: 'free_text' as const } : {}),
        ...(nodeType === 'condition'
          ? { variable: '', operator: 'equals' as const, value: '' }
          : {}),
      };

      const newNode: FlowNode = {
        id: newId,
        type: NODE_TYPE_MAP[nodeType],
        position,
        data: defaultData,
      };

      setNodes((nds: FlowNode[]) => [...nds, newNode]);
    },
    [setNodes],
  );

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: FlowNode) => {
      onNodeSelect(node);
    },
    [onNodeSelect],
  );

  const onPaneClick = useCallback(() => {
    onNodeSelect(null);
  }, [onNodeSelect]);

  return (
    <div ref={reactFlowWrapper} className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={(instance: ReactFlowInstance) => {
          reactFlowInstance.current = instance;
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        defaultEdgeOptions={{
          style: { strokeWidth: 2, stroke: '#94a3b8' },
          type: 'smoothstep',
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Controls position="bottom-right" />
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#e5e7eb" />
      </ReactFlow>
    </div>
  );
}
