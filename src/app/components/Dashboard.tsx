"use client";
import React, { useState } from "react";
import AgentManager from "./AgentManager";
import TranscriptLogs from "./dashboard/TranscriptLogs";
import AgentConfiguration from "./dashboard/AgentConfiguration";
import Statistics from "./dashboard/Statistics";
import CallResults from "./dashboard/CallResults";
import DebugView from "./DebugView";
import MakeCall from "./MakeCall";
import FlowEditorModal from "./flow-editor/FlowEditorModal";

type DashboardSection =
  | 'overview'
  | 'agents'
  | 'transcripts'
  | 'call-results'
  | 'statistics'
  | 'settings'
  | 'debug';

interface DashboardProps {
  onClose: () => void;
}

export default function Dashboard({ onClose }: DashboardProps) {
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [showAgentManager, setShowAgentManager] = useState(false);
  const [showDebugView, setShowDebugView] = useState(false);
  const [showMakeCall, setShowMakeCall] = useState(false);
  const [showPhoneAgentConfig, setShowPhoneAgentConfig] = useState(false);

  const menuItems = [
    { id: 'overview' as DashboardSection, label: 'Prezentare Generala', icon: '📊' },
    { id: 'agents' as DashboardSection, label: 'Agenti AI', icon: '🤖' },
    { id: 'transcripts' as DashboardSection, label: 'Loguri Conversatii', icon: '💬' },
    { id: 'call-results' as DashboardSection, label: 'Rezultate Apeluri', icon: '📋' },
    { id: 'statistics' as DashboardSection, label: 'Statistici', icon: '📈' },
    { id: 'settings' as DashboardSection, label: 'Setari', icon: '⚙️' },
    { id: 'debug' as DashboardSection, label: 'Debug View', icon: '🔧' },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <div className="space-y-6">
            <h2 className="text-4xl font-extrabold text-black mb-6 border-b-2 border-gray-300 pb-3">Prezentare Generala</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-base font-medium text-gray-700 mb-2">Agenti Activi</div>
                <div className="text-3xl font-bold text-gray-900">-</div>
                <div className="text-sm text-gray-800 mt-2">Configurati in sistem</div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-base font-medium text-gray-700 mb-2">Conversatii Astazi</div>
                <div className="text-3xl font-bold text-gray-900">-</div>
                <div className="text-sm text-gray-800 mt-2">Total interactiuni</div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-base font-medium text-gray-700 mb-2">Apeluri Recente</div>
                <div className="text-3xl font-bold text-gray-900">-</div>
                <div className="text-sm text-gray-800 mt-2">Rezultate colectate</div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Actiuni Rapide</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setShowAgentManager(true)}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <div className="font-semibold text-gray-900">Gestionare Agenti</div>
                  <div className="text-sm text-gray-700 mt-1">Configureaza agentii AI</div>
                </button>
                <button
                  onClick={() => setShowPhoneAgentConfig(true)}
                  className="p-4 border-2 border-orange-400 rounded-lg hover:bg-orange-100 text-left bg-orange-50 transition-colors"
                >
                  <div className="font-semibold text-orange-900">Config Agent Telefonie</div>
                  <div className="text-sm text-orange-800 mt-1">Editor flux conversatie</div>
                </button>
                <button
                  onClick={() => setShowMakeCall(true)}
                  className="p-4 border-2 border-blue-400 rounded-lg hover:bg-blue-100 text-left bg-blue-50 transition-colors"
                >
                  <div className="font-semibold text-blue-900">Apelare</div>
                  <div className="text-sm text-blue-800 mt-1">Fa un apel telefonic</div>
                </button>
                <button
                  onClick={() => setActiveSection('call-results')}
                  className="p-4 border-2 border-green-400 rounded-lg hover:bg-green-100 text-left bg-green-50 transition-colors"
                >
                  <div className="font-semibold text-green-900">Rezultate Apeluri</div>
                  <div className="text-sm text-green-800 mt-1">Raspunsuri colectate</div>
                </button>
                <button
                  onClick={() => setActiveSection('transcripts')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <div className="font-semibold text-gray-900">Vezi Loguri</div>
                  <div className="text-sm text-gray-700 mt-1">Conversatii recente</div>
                </button>
              </div>
            </div>
          </div>
        );
      case 'agents':
        return <AgentConfiguration onShowAgentManager={() => setShowAgentManager(true)} />;
      case 'transcripts':
        return <TranscriptLogs />;
      case 'call-results':
        return <CallResults />;
      case 'statistics':
        return <Statistics />;
      case 'settings':
        return (
          <div className="space-y-6">
            <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Setari</h2>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4">Config Agent Telefonie</h3>
              <p className="text-gray-700 mb-4">Editeaza scriptul de conversatie al agentului telefonic folosind editorul de flux.</p>
              <button
                onClick={() => setShowPhoneAgentConfig(true)}
                className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
              >
                Deschide Editor Flux
              </button>
            </div>
          </div>
        );
      case 'debug':
        return (
          <div className="space-y-6">
            <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Debug View</h2>
            <div className="bg-white p-6 rounded-lg shadow">
              <p className="text-gray-800 mb-4">
                Debug View-ul original cu transcript, events si controale pentru testare.
              </p>
              <button
                onClick={() => setShowDebugView(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >
                Deschide Debug View
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-100 z-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg flex flex-col">
        <div className="p-6 border-b bg-white">
          <h1 className="text-2xl font-bold text-black">Dashboard</h1>
          <p className="text-sm font-medium text-gray-800 mt-1">Gestionare Agenti AI</p>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition-colors ${
                    activeSection === item.id
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-gray-900 hover:bg-gray-100 font-medium'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t">
          {onClose && (
            <button
              onClick={onClose}
              className="w-full bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
            >
              Inchide Dashboard
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto bg-white">
        <div className="p-8">
          {renderContent()}
        </div>
      </div>

      {/* Modals */}
      {showAgentManager && (
        <AgentManager
          onAgentSetChange={() => {}}
          onClose={() => setShowAgentManager(false)}
        />
      )}

      {showDebugView && (
        <DebugView
          onClose={() => setShowDebugView(false)}
        />
      )}

      {showMakeCall && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 relative">
            <button
              onClick={() => setShowMakeCall(false)}
              className="absolute top-4 right-4 text-gray-700 hover:text-gray-700 text-xl"
              title="Inchide"
            >
              x
            </button>
            <MakeCall />
          </div>
        </div>
      )}

      {showPhoneAgentConfig && (
        <FlowEditorModal
          onClose={() => setShowPhoneAgentConfig(false)}
        />
      )}
    </div>
  );
}
