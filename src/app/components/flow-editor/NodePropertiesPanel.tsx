"use client";

import React from 'react';
import type { FlowNode, FlowNodeData } from '@/app/types/flow';

interface NodePropertiesPanelProps {
  node: FlowNode | null;
  onUpdate: (id: string, data: Partial<FlowNodeData>) => void;
  onDelete: (id: string) => void;
  className?: string;
}

const responseTypeLabels: Record<string, string> = {
  free_text: 'Text liber',
  yes_no: 'Da / Nu',
  choice: 'Alegere multipla',
};

export default function NodePropertiesPanel({
  node,
  onUpdate,
  onDelete,
  className,
}: NodePropertiesPanelProps) {
  if (!node) {
    return (
      <div className={className}>
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
          Proprietati
        </div>
        <p className="text-sm text-gray-400 px-1">
          Selecteaza un nod pentru a-i edita proprietatile.
        </p>
      </div>
    );
  }

  const d = node.data;
  const isStart = d.nodeType === 'start';

  const update = (changes: Partial<FlowNodeData>) => {
    onUpdate(node.id, changes);
  };

  return (
    <div className={className}>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1">
        Proprietati
      </div>

      <div className="space-y-3">
        {/* Label */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Eticheta</label>
          <input
            type="text"
            value={d.label}
            onChange={(e) => update({ label: e.target.value })}
            disabled={isStart}
            className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
        </div>

        {/* Text (for greeting, question, message, end) */}
        {d.nodeType !== 'start' && d.nodeType !== 'condition' && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Text</label>
            <textarea
              value={d.text || ''}
              onChange={(e) => update({ text: e.target.value })}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              rows={3}
              placeholder={
                d.nodeType === 'greeting'
                  ? 'Salutarea initiala...'
                  : d.nodeType === 'question'
                    ? 'Intrebarea de adresat...'
                    : d.nodeType === 'end'
                      ? 'Mesajul de incheiere...'
                      : 'Mesajul...'
              }
            />
          </div>
        )}

        {/* Response type (question only) */}
        {d.nodeType === 'question' && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Tip raspuns</label>
            <div className="flex gap-1.5 flex-wrap">
              {(['free_text', 'yes_no', 'choice'] as const).map((rt) => (
                <button
                  key={rt}
                  onClick={() => update({ responseType: rt })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    d.responseType === rt
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                  }`}
                >
                  {responseTypeLabels[rt]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Choices (question with choice type) */}
        {d.nodeType === 'question' && d.responseType === 'choice' && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Optiuni (cate una pe linie)
            </label>
            <textarea
              value={(d.choices || []).join('\n')}
              onChange={(e) =>
                update({ choices: e.target.value.split('\n').filter((c) => c.trim()) })
              }
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              rows={3}
              placeholder={'Optiune 1\nOptiune 2\nOptiune 3'}
            />
          </div>
        )}

        {/* Variable name (question) */}
        {d.nodeType === 'question' && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Nume variabila (optional)
            </label>
            <input
              type="text"
              value={d.variableName || ''}
              onChange={(e) => update({ variableName: e.target.value })}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="ex: doreste_programare"
            />
          </div>
        )}

        {/* Condition fields */}
        {d.nodeType === 'condition' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Variabila</label>
              <input
                type="text"
                value={d.variable || ''}
                onChange={(e) => update({ variable: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ex: doreste_programare"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Operator</label>
              <select
                value={d.operator || 'equals'}
                onChange={(e) =>
                  update({ operator: e.target.value as FlowNodeData['operator'] })
                }
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="equals">Este egal cu</option>
                <option value="contains">Contine</option>
                <option value="not_equals">Nu este egal cu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Valoare</label>
              <input
                type="text"
                value={d.value || ''}
                onChange={(e) => update({ value: e.target.value })}
                className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ex: da"
              />
            </div>
          </>
        )}

        {/* Delete button */}
        {!isStart && (
          <button
            onClick={() => onDelete(node.id)}
            className="w-full mt-2 px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
          >
            Sterge nod
          </button>
        )}
      </div>
    </div>
  );
}
