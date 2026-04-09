"use client";

import React, { useState } from 'react';
import type { SavedFlow } from '@/app/types/flow';
import { VOICE_OPTIONS } from '@/app/types/flow';
import type { ValidationResult } from '@/app/lib/flowValidation';

interface FlowToolbarProps {
  flow: SavedFlow | null;
  onFlowUpdate: (updates: Partial<SavedFlow>) => void;
  onSave: () => Promise<void>;
  onValidate: () => ValidationResult | null;
  onTestFlow?: () => void;
  isSaving: boolean;
  saveStatus: { success: boolean; message: string } | null;
}

export default function FlowToolbar({
  flow,
  onFlowUpdate,
  onSave,
  onValidate,
  onTestFlow,
  isSaving,
  saveStatus,
}: FlowToolbarProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);

  if (!flow) return null;

  const handleValidate = () => {
    const result = onValidate();
    setValidationResult(result);
    setTimeout(() => setValidationResult(null), 5000);
  };

  return (
    <div className="bg-white border-b px-4 py-2 flex items-center gap-3 flex-shrink-0">
      {/* Flow name */}
      <input
        type="text"
        value={flow.name}
        onChange={(e) => onFlowUpdate({ name: e.target.value })}
        className="text-sm font-semibold text-gray-900 border border-transparent hover:border-gray-300 focus:border-blue-500 rounded px-2 py-1 focus:outline-none bg-transparent"
        style={{ minWidth: 140 }}
      />

      {/* Settings toggle */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
      >
        {flow.language} / {flow.voice}
        <svg
          className={`inline-block w-3 h-3 ml-1 transition-transform ${showSettings ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 16 16"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {/* Active indicator */}
      <div
        className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full cursor-pointer transition-colors ${
          flow.isActive
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
        }`}
        onClick={() => onFlowUpdate({ isActive: !flow.isActive })}
        title={flow.isActive ? 'Acest flow este activ pentru apeluri' : 'Activeaza acest flow'}
      >
        <div
          className={`w-2 h-2 rounded-full ${flow.isActive ? 'bg-green-500' : 'bg-gray-400'}`}
        />
        {flow.isActive ? 'Activ' : 'Inactiv'}
      </div>

      <div className="flex-1" />

      {/* Validation result */}
      {validationResult && (
        <div
          className={`text-xs px-2 py-1 rounded ${
            validationResult.valid
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}
        >
          {validationResult.valid
            ? 'Flow valid!'
            : validationResult.errors[0]}
          {validationResult.warnings.length > 0 && validationResult.valid && (
            <span className="text-amber-600 ml-2">
              ({validationResult.warnings.length} avertismente)
            </span>
          )}
        </div>
      )}

      {/* Save status */}
      {saveStatus && (
        <span
          className={`text-xs px-2 py-1 rounded ${
            saveStatus.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {saveStatus.message}
        </span>
      )}

      {/* Validate button */}
      <button
        onClick={handleValidate}
        className="text-xs px-3 py-1.5 border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700 font-medium transition-colors"
      >
        Valideaza
      </button>

      {/* Test flow button */}
      {onTestFlow && (
        <button
          onClick={onTestFlow}
          className="text-xs px-3 py-1.5 bg-teal-600 text-white rounded-md font-medium hover:bg-teal-700 transition-colors"
        >
          Testeaza
        </button>
      )}

      {/* Save button */}
      <button
        onClick={onSave}
        disabled={isSaving}
        className="text-xs px-4 py-1.5 bg-blue-600 text-white rounded-md font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
      >
        {isSaving ? 'Se salveaza...' : 'Salveaza'}
      </button>

      {/* Settings dropdown */}
      {showSettings && (
        <div className="absolute top-full left-0 right-0 bg-white border-b shadow-md px-4 py-3 z-10">
          <div className="grid grid-cols-4 gap-3 max-w-3xl">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Limba</label>
              <input
                type="text"
                value={flow.language}
                onChange={(e) => onFlowUpdate({ language: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Voce</label>
              <select
                value={flow.voice}
                onChange={(e) => onFlowUpdate({ voice: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Instructiuni de baza
              </label>
              <textarea
                value={flow.instructions}
                onChange={(e) => onFlowUpdate({ instructions: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-xs font-mono text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                rows={3}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
