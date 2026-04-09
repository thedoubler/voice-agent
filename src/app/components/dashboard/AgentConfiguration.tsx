"use client";
import React, { useState, useEffect } from "react";
import { additionalAgents } from '@/app/agentConfigs/additionalAgents';
import { allAgentSets } from '@/app/agentConfigs';

interface AgentConfigurationProps {
  onShowAgentManager: () => void;
}

export default function AgentConfiguration({ onShowAgentManager }: AgentConfigurationProps) {
  const [activeAgents, setActiveAgents] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('selectedAgentSet');
    if (saved) {
      try {
        const agentNames = JSON.parse(saved);
        setActiveAgents(agentNames);
      } catch (e) {
        console.error('Error loading active agents:', e);
      }
    }
  }, []);

  const allAgents = [
    ...Object.values(allAgentSets).flat(),
    ...additionalAgents,
  ];

  const uniqueAgents = Array.from(
    new Map(allAgents.map(agent => [agent.name, agent])).values()
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Configurare Agenți AI</h2>
        <button
          onClick={onShowAgentManager}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Gestionare Agenți
        </button>
      </div>

      {/* Agenți Activi */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Agenți Activi</h3>
        {activeAgents.length === 0 ? (
          <div className="text-gray-700">Nu sunt agenți activi. Apasă &quot;Gestionare Agenți&quot; pentru a adăuga.</div>
        ) : (
          <div className="space-y-2">
            {activeAgents.map(agentName => {
              const agent = uniqueAgents.find(a => a.name === agentName);
              return (
                <div key={agentName} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{agentName}</div>
                    {agent && (
                      <div className="text-sm text-gray-800">
                        Voce: {agent.voice || 'sage'} | {agent.handoffDescription || 'Fără descriere'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Toți Agenții Disponibili */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Toți Agenții Disponibili</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {uniqueAgents.map(agent => (
            <div
              key={agent.name}
              className={`p-4 border rounded-lg ${
                activeAgents.includes(agent.name) ? 'bg-blue-50 border-blue-300' : ''
              }`}
            >
              <div className="font-semibold text-gray-900 mb-1">{agent.name}</div>
              <div className="text-sm text-gray-800 mb-2">
                Voce: <span className="font-semibold">{agent.voice || 'sage'}</span>
              </div>
              {agent.handoffDescription && (
                <div className="text-sm text-gray-800 line-clamp-2">
                  {agent.handoffDescription}
                </div>
              )}
              {activeAgents.includes(agent.name) && (
                <div className="mt-2 text-xs text-blue-600 font-medium">✓ Activ</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

