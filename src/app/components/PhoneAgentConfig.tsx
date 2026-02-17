"use client";

import React, { useState, useEffect } from 'react';

interface PhoneAgentConfig {
  instructions: string;
  questions: string[];
  greeting: string;
}

interface PhoneAgentConfigProps {
  onClose: () => void;
}

export default function PhoneAgentConfig({ onClose }: PhoneAgentConfigProps) {
  const [config, setConfig] = useState<PhoneAgentConfig>({
    instructions: `You are a helpful AI assistant handling phone calls. 
- Greet the caller warmly and naturally when the call connects
- Be conversational, friendly, and helpful
- Listen carefully to what the caller says
- Respond naturally as if you're having a real phone conversation
- Keep responses concise but informative
- Ask clarifying questions when needed`,
    questions: [],
    greeting: 'Hello! How can I help you today?',
  });

  const [newQuestion, setNewQuestion] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Load saved config on mount
  useEffect(() => {
    fetch('/api/twilio/agent-config')
      .then(res => res.json())
      .then(data => {
        if (data.config) {
          setConfig(data.config);
        }
      })
      .catch(err => console.error('Error loading config:', err));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus(null);

    try {
      const response = await fetch('/api/twilio/agent-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ config }),
      });

      const data = await response.json();

      if (response.ok) {
        setSaveStatus({
          success: true,
          message: 'Configurația a fost salvată cu succes!',
        });
        setTimeout(() => setSaveStatus(null), 3000);
      } else {
        setSaveStatus({
          success: false,
          message: data.message || data.error || 'Eroare la salvare',
        });
      }
    } catch (error: any) {
      setSaveStatus({
        success: false,
        message: error.message || 'Eroare de rețea',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddQuestion = () => {
    if (newQuestion.trim()) {
      setConfig({
        ...config,
        questions: [...config.questions, newQuestion.trim()],
      });
      setNewQuestion('');
    }
  };

  const handleRemoveQuestion = (index: number) => {
    setConfig({
      ...config,
      questions: config.questions.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center shadow-sm">
          <h2 className="text-2xl font-bold text-gray-900">
            📞 Configurare Agent Telefonie
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-900 text-3xl font-bold leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Greeting */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Salutare inițială
            </label>
            <textarea
              value={config.greeting}
              onChange={(e) => setConfig({ ...config, greeting: e.target.value })}
              placeholder="Hello! How can I help you today?"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base text-gray-900 bg-white"
              rows={2}
            />
            <p className="text-xs text-gray-500 mt-1">
              Mesajul pe care AI-ul îl va spune când se conectează apelul
            </p>
          </div>

          {/* Instructions */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Instrucțiuni pentru AI
            </label>
            <textarea
              value={config.instructions}
              onChange={(e) => setConfig({ ...config, instructions: e.target.value })}
              placeholder="Instrucțiuni pentru comportamentul AI-ului..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base font-mono text-sm text-gray-900 bg-white"
              rows={8}
            />
            <p className="text-xs text-gray-500 mt-1">
              Descrie cum ar trebui să se comporte AI-ul în timpul conversației
            </p>
          </div>

          {/* Questions */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Întrebări de adresat
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddQuestion()}
                placeholder="Adaugă o întrebare..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base text-gray-900 bg-white"
              />
              <button
                onClick={handleAddQuestion}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
              >
                Adaugă
              </button>
            </div>

            {config.questions.length > 0 && (
              <div className="space-y-2">
                {config.questions.map((question, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <span className="flex-1 text-gray-800">{question}</span>
                    <button
                      onClick={() => handleRemoveQuestion(index)}
                      className="text-red-600 hover:text-red-800 font-bold"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-gray-500 mt-2">
              AI-ul va adresa aceste întrebări în ordinea specificată și va aștepta răspunsuri
            </p>
          </div>

          {/* Save Status */}
          {saveStatus && (
            <div
              className={`p-3 rounded-lg text-sm ${
                saveStatus.success
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {saveStatus.message}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isSaving ? 'Se salvează...' : 'Salvează Configurația'}
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Închide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
