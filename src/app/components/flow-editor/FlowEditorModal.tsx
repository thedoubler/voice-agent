"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { ReactFlowProvider, useNodesState, useEdgesState } from '@xyflow/react';
import { v4 as uuidv4 } from 'uuid';

import FlowCanvas from './FlowCanvas';
import FlowToolbar from './FlowToolbar';
import FlowListSidebar from './FlowListSidebar';
import NodePalette from './NodePalette';
import NodePropertiesPanel from './NodePropertiesPanel';
import TestFlowPanel from './TestFlowPanel';

import type { SavedFlow, FlowNode, FlowEdge, FlowNodeData } from '@/app/types/flow';
import { createDefaultFlow } from '@/app/types/flow';
import { validateFlow } from '@/app/lib/flowValidation';

interface FlowEditorModalProps {
  onClose: () => void;
}

function FlowEditorInner({ onClose }: FlowEditorModalProps) {
  // --- Flow list state ---
  const [flows, setFlows] = useState<SavedFlow[]>([]);
  const [selectedFlowId, setSelectedFlowId] = useState<string | null>(null);
  const [currentFlow, setCurrentFlow] = useState<SavedFlow | null>(null);

  // --- Canvas state ---
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>([]);
  const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);

  // --- Save state ---
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);

  // --- Test panel state ---
  const [showTestPanel, setShowTestPanel] = useState(false);

  // --- Load all flows on mount ---
  useEffect(() => {
    loadFlows();
  }, []);

  const loadFlows = async () => {
    try {
      const res = await fetch('/api/twilio/flows');
      const data = await res.json();
      const flowList = data.flows || [];
      setFlows(flowList);

      // If no flows exist, don't auto-select
      if (flowList.length > 0 && !selectedFlowId) {
        // Select the active one, or the first one
        const active = flowList.find((f: SavedFlow) => f.isActive);
        selectFlow(active?.id || flowList[0].id, flowList);
      }
    } catch (err) {
      console.error('Error loading flows:', err);
    }
  };

  const selectFlow = (flowId: string, flowList?: SavedFlow[]) => {
    const list = flowList || flows;
    const flow = list.find((f) => f.id === flowId);
    if (!flow) return;

    setSelectedFlowId(flowId);
    setCurrentFlow(flow);
    setNodes(flow.nodes);
    setEdges(flow.edges);
    setSelectedNode(null);
  };

  // --- CRUD operations ---

  const handleCreate = () => {
    const id = uuidv4();
    const newFlow = createDefaultFlow(id, `Flow ${flows.length + 1}`);
    setFlows((prev) => [newFlow, ...prev]);
    selectFlow(id, [newFlow, ...flows]);
  };

  const handleDelete = async (flowId: string) => {
    try {
      await fetch(`/api/twilio/flows/${flowId}`, { method: 'DELETE' });
      const newFlows = flows.filter((f) => f.id !== flowId);
      setFlows(newFlows);
      if (selectedFlowId === flowId) {
        if (newFlows.length > 0) {
          selectFlow(newFlows[0].id, newFlows);
        } else {
          setSelectedFlowId(null);
          setCurrentFlow(null);
          setNodes([]);
          setEdges([]);
        }
      }
    } catch (err) {
      console.error('Error deleting flow:', err);
    }
  };

  const handleDuplicate = (flowId: string) => {
    const original = flows.find((f) => f.id === flowId);
    if (!original) return;

    const newId = uuidv4();
    const now = new Date().toISOString();
    const duplicate: SavedFlow = {
      ...original,
      id: newId,
      name: `${original.name} (copie)`,
      isActive: false,
      createdAt: now,
      updatedAt: now,
    };
    setFlows((prev) => [duplicate, ...prev]);
    selectFlow(newId, [duplicate, ...flows]);
  };

  const handleMigrate = async () => {
    try {
      const res = await fetch('/api/twilio/flows/migrate', { method: 'POST' });
      const data = await res.json();
      if (data.flow) {
        await loadFlows();
        selectFlow(data.flow.id);
      }
    } catch (err) {
      console.error('Error migrating:', err);
    }
  };

  // --- Save current flow ---

  const handleSave = async () => {
    if (!currentFlow) return;
    setIsSaving(true);
    setSaveStatus(null);

    try {
      const flowToSave: SavedFlow = {
        ...currentFlow,
        nodes: nodes as FlowNode[],
        edges: edges as FlowEdge[],
        updatedAt: new Date().toISOString(),
      };

      const isNew = !flows.find((f) => f.id === flowToSave.id)?.createdAt;
      const url = isNew
        ? '/api/twilio/flows'
        : `/api/twilio/flows/${flowToSave.id}`;
      const method = isNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flow: flowToSave }),
      });

      if (res.ok) {
        setSaveStatus({ success: true, message: 'Salvat!' });
        setCurrentFlow(flowToSave);
        setFlows((prev) =>
          prev.map((f) => (f.id === flowToSave.id ? flowToSave : f)),
        );
        // If we set this as active, deactivate others in local state
        if (flowToSave.isActive) {
          setFlows((prev) =>
            prev.map((f) =>
              f.id === flowToSave.id ? f : { ...f, isActive: false },
            ),
          );
        }
        setTimeout(() => setSaveStatus(null), 3000);
      } else {
        const data = await res.json();
        setSaveStatus({ success: false, message: data.error || 'Eroare la salvare' });
      }
    } catch (err: any) {
      setSaveStatus({ success: false, message: err.message || 'Eroare de retea' });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Flow metadata updates ---

  const handleFlowUpdate = (updates: Partial<SavedFlow>) => {
    if (!currentFlow) return;
    setCurrentFlow((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  // --- Validation ---

  const handleValidate = () => {
    return validateFlow(nodes as FlowNode[], edges as FlowEdge[]);
  };

  // --- Node property updates ---

  const handleNodeUpdate = useCallback(
    (nodeId: string, dataUpdates: Partial<FlowNodeData>) => {
      setNodes((nds: FlowNode[]) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...dataUpdates } } : n,
        ),
      );
      // Update selected node preview
      setSelectedNode((prev) =>
        prev && prev.id === nodeId
          ? { ...prev, data: { ...prev.data, ...dataUpdates } }
          : prev,
      );
    },
    [setNodes],
  );

  const handleNodeDelete = useCallback(
    (nodeId: string) => {
      setNodes((nds: FlowNode[]) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds: FlowEdge[]) =>
        eds.filter((e) => e.source !== nodeId && e.target !== nodeId),
      );
      if (selectedNode?.id === nodeId) setSelectedNode(null);
    },
    [setNodes, setEdges, selectedNode],
  );

  const handleNodeSelect = useCallback((node: FlowNode | null) => {
    setSelectedNode(node);
  }, []);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-gray-50 rounded-xl shadow-2xl w-[95vw] h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b px-4 py-3 flex items-center justify-between flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Editor Flow Conversatie</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800 text-xl transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Body: sidebar + canvas + properties */}
        <div className="flex flex-1 overflow-hidden relative">
          {/* Left sidebar: flow list + node palette */}
          <div className="w-52 border-r bg-white flex flex-col flex-shrink-0 overflow-y-auto">
            <div className="p-3 flex-1">
              <FlowListSidebar
                flows={flows}
                selectedFlowId={selectedFlowId}
                onSelect={(id) => selectFlow(id)}
                onCreate={handleCreate}
                onDelete={handleDelete}
                onDuplicate={handleDuplicate}
                onMigrate={handleMigrate}
              />
            </div>
            <div className="border-t p-3">
              <NodePalette />
            </div>
          </div>

          {/* Center: toolbar + canvas */}
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <FlowToolbar
              flow={currentFlow}
              onFlowUpdate={handleFlowUpdate}
              onSave={handleSave}
              onValidate={handleValidate}
              onTestFlow={currentFlow ? () => setShowTestPanel(true) : undefined}
              isSaving={isSaving}
              saveStatus={saveStatus}
            />
            {currentFlow ? (
              <FlowCanvas
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                setNodes={setNodes}
                setEdges={setEdges}
                onNodeSelect={handleNodeSelect}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <p className="text-lg mb-2">Niciun flow selectat</p>
                  <p className="text-sm">Creeaza un flow nou sau importa configuratia existenta.</p>
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar: node properties */}
          {!showTestPanel && (
            <div className="w-56 border-l bg-white p-3 overflow-y-auto flex-shrink-0">
              <NodePropertiesPanel
                node={selectedNode}
                onUpdate={handleNodeUpdate}
                onDelete={handleNodeDelete}
              />
            </div>
          )}

          {/* Test flow panel */}
          {showTestPanel && currentFlow && (
            <TestFlowPanel
              flow={currentFlow}
              nodes={nodes as FlowNode[]}
              edges={edges as FlowEdge[]}
              onClose={() => setShowTestPanel(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function FlowEditorModal({ onClose }: FlowEditorModalProps) {
  return (
    <ReactFlowProvider>
      <FlowEditorInner onClose={onClose} />
    </ReactFlowProvider>
  );
}
