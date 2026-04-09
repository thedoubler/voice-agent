"use client";
import React, { useState, useEffect } from "react";
import { RealtimeAgent } from '@openai/agents/realtime';
import { AVAILABLE_VOICES, type VoiceType, additionalAgents } from '@/app/agentConfigs/additionalAgents';
import { tool } from '@openai/agents/realtime';

interface CustomAgentConfig {
  id: string;
  name: string;
  voice: VoiceType;
  handoffDescription: string;
  instructions: string;
  tools: any[];
}

interface AgentManagerProps {
  onAgentSetChange: (agents: RealtimeAgent[]) => void;
  onClose: () => void;
}

export default function AgentManager({ onAgentSetChange, onClose }: AgentManagerProps) {
  const [customAgents, setCustomAgents] = useState<CustomAgentConfig[]>([]);
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAgent, setEditingAgent] = useState<CustomAgentConfig | null>(null);
  
  const [formData, setFormData] = useState<CustomAgentConfig>({
    id: '',
    name: '',
    voice: 'sage',
    handoffDescription: '',
    instructions: '',
    tools: [],
  });

  // Încarcă agenții salvați din localStorage
  useEffect(() => {
    const saved = localStorage.getItem('customAgents');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setCustomAgents(parsed);
      } catch (e) {
        console.error('Error loading custom agents:', e);
      }
    }
  }, []);

  // Salvează agenții în localStorage
  const saveAgents = (agents: CustomAgentConfig[]) => {
    localStorage.setItem('customAgents', JSON.stringify(agents));
    setCustomAgents(agents);
  };

  // Creează RealtimeAgent din configurație
  const createRealtimeAgent = (config: CustomAgentConfig): RealtimeAgent => {
    return new RealtimeAgent({
      name: config.name,
      voice: config.voice,
      handoffDescription: config.handoffDescription,
      instructions: config.instructions,
      tools: config.tools.map(t => {
        if (typeof t === 'string') {
          // Dacă e doar un string, încercăm să găsim tool-ul din agentConfigs
          return tool({
            name: t,
            description: `Tool: ${t}`,
            parameters: { 
              type: 'object', 
              properties: {}, 
              required: [],
              additionalProperties: false 
            },
            execute: async () => ({ success: true }),
          });
        }
        return t;
      }),
    });
  };

  // Aplică selecția agenților
  const applyAgentSet = () => {
    const agentsToUse: RealtimeAgent[] = [];
    
    // Adaugă agenții predefiniți selectați din additionalAgents
    selectedAgents.forEach(agentId => {
      const predefinedAgent = additionalAgents.find(a => a.name === agentId);
      if (predefinedAgent) {
        agentsToUse.push(predefinedAgent);
        console.log(`Added predefined agent: ${predefinedAgent.name} (voice: ${predefinedAgent.voice})`);
      }
    });

    // Adaugă agenții custom selectați
    selectedAgents.forEach(agentId => {
      const customAgent = customAgents.find(a => a.id === agentId);
      if (customAgent) {
        const agent = createRealtimeAgent(customAgent);
        agentsToUse.push(agent);
        console.log(`Added custom agent: ${agent.name}`);
      }
    });

    console.log(`Applying ${agentsToUse.length} agents:`, agentsToUse.map(a => `${a.name} (${a.voice})`));
    
    if (agentsToUse.length > 0) {
      onAgentSetChange(agentsToUse);
    } else {
      alert('Nu ai selectat niciun agent. Te rugăm să selectezi cel puțin un agent.');
    }
  };

  const handleAddAgent = () => {
    if (!formData.name.trim()) {
      alert('Te rugăm să introduci un nume pentru agent');
      return;
    }

    const newAgent: CustomAgentConfig = {
      ...formData,
      id: editingAgent?.id || `custom-${Date.now()}`,
    };

    let updatedAgents: CustomAgentConfig[];
    if (editingAgent) {
      updatedAgents = customAgents.map(a => a.id === editingAgent.id ? newAgent : a);
    } else {
      updatedAgents = [...customAgents, newAgent];
    }

    saveAgents(updatedAgents);
    setFormData({
      id: '',
      name: '',
      voice: 'sage',
      handoffDescription: '',
      instructions: '',
      tools: [],
    });
    setShowAddForm(false);
    setEditingAgent(null);
  };

  const handleDeleteAgent = (id: string) => {
    if (confirm('Ești sigur că vrei să ștergi acest agent?')) {
      const updated = customAgents.filter(a => a.id !== id);
      saveAgents(updated);
      setSelectedAgents(selectedAgents.filter(a => a !== id));
    }
  };

  const handleEditAgent = (agent: CustomAgentConfig) => {
    setEditingAgent(agent);
    setFormData(agent);
    setShowAddForm(true);
  };

  const toggleAgentSelection = (agentId: string) => {
    setSelectedAgents(prev => 
      prev.includes(agentId) 
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId]
    );
  };

  const allAvailableAgents = [
    ...additionalAgents.map(agent => ({
      id: agent.name,
      name: agent.name,
      voice: agent.voice || 'sage',
      handoffDescription: agent.handoffDescription || '',
      isCustom: false,
    })),
    ...customAgents.map(agent => ({
      id: agent.id,
      name: agent.name,
      voice: agent.voice,
      handoffDescription: agent.handoffDescription,
      isCustom: true,
    })),
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Gestionare Agenți AI</h2>
          <button
            onClick={onClose}
            className="text-gray-700 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Lista de agenți disponibili */}
        {/* Informații despre voci */}
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <h3 className="text-sm font-semibold mb-2">Voci Disponibile:</h3>
          <div className="text-xs text-gray-800">
            {AVAILABLE_VOICES.join(', ')}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Agenți Disponibili</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {allAvailableAgents.map(agent => (
              <div
                key={agent.id}
                className={`p-3 border rounded-lg flex items-center justify-between ${
                  selectedAgents.includes(agent.id) ? 'bg-blue-50 border-blue-300' : 'border-gray-200'
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedAgents.includes(agent.id)}
                      onChange={() => toggleAgentSelection(agent.id)}
                      className="w-4 h-4"
                    />
                    <span className="font-medium">{agent.name}</span>
                    <span className="text-sm text-gray-700">({agent.voice})</span>
                    {agent.isCustom && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Custom</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-800 mt-1 ml-6">{agent.handoffDescription}</p>
                </div>
                {agent.isCustom && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const customAgent = customAgents.find(a => a.id === agent.id);
                        if (customAgent) handleEditAgent(customAgent);
                      }}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Editează
                    </button>
                    <button
                      onClick={() => handleDeleteAgent(agent.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Șterge
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Buton pentru adăugare agent nou */}
        <div className="mb-4">
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setEditingAgent(null);
              setFormData({
                id: '',
                name: '',
                voice: 'sage',
                handoffDescription: '',
                instructions: '',
                tools: [],
              });
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            {showAddForm ? 'Anulează' : '+ Adaugă Agent Nou'}
          </button>
        </div>

        {/* Formular pentru adăugare/editare agent */}
        {showAddForm && (
          <div className="border-t pt-4 mt-4">
            <h3 className="text-lg font-semibold mb-3">
              {editingAgent ? 'Editează Agent' : 'Adaugă Agent Nou'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nume Agent *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="ex: agentSuport"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Voce *</label>
                <select
                  value={formData.voice}
                  onChange={(e) => setFormData({ ...formData, voice: e.target.value as VoiceType })}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  {AVAILABLE_VOICES.map(voice => (
                    <option key={voice} value={voice}>{voice}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Descriere Handoff</label>
                <input
                  type="text"
                  value={formData.handoffDescription}
                  onChange={(e) => setFormData({ ...formData, handoffDescription: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Descriere pentru transfer către acest agent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Instrucțiuni *</label>
                <textarea
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 h-32"
                  placeholder="Instrucțiuni detaliate pentru agent..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleAddAgent}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  {editingAgent ? 'Salvează Modificările' : 'Adaugă Agent'}
                </button>
                <button
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingAgent(null);
                  }}
                  className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
                >
                  Anulează
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Butoane de acțiune */}
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
          <button
            onClick={onClose}
            className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
          >
            Închide
          </button>
          <button
            onClick={() => {
              if (selectedAgents.length === 0) {
                alert('Te rugăm să selectezi cel puțin un agent!');
                return;
              }
              console.log('Applying agents:', selectedAgents);
              applyAgentSet();
              alert(`Agenții selectați (${selectedAgents.length}) au fost aplicați! Sesiunea se va reconecta automat.`);
              onClose();
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={selectedAgents.length === 0}
          >
            Aplică Agenții Selectați ({selectedAgents.length})
          </button>
        </div>
      </div>
    </div>
  );
}

