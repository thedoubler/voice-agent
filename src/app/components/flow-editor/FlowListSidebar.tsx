"use client";

import React from 'react';
import type { SavedFlow } from '@/app/types/flow';

interface FlowListSidebarProps {
  flows: SavedFlow[];
  selectedFlowId: string | null;
  onSelect: (flowId: string) => void;
  onCreate: () => void;
  onDelete: (flowId: string) => void;
  onDuplicate: (flowId: string) => void;
  onMigrate: () => void;
  className?: string;
}

export default function FlowListSidebar({
  flows,
  selectedFlowId,
  onSelect,
  onCreate,
  onDelete,
  onDuplicate,
  onMigrate,
  className,
}: FlowListSidebarProps) {
  return (
    <div className={`flex flex-col ${className || ''}`}>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
        Flow-uri
      </div>

      {/* Flow list */}
      <div className="flex-1 overflow-y-auto space-y-1">
        {flows.length === 0 && (
          <p className="text-xs text-gray-400 px-1">Niciun flow creat.</p>
        )}
        {flows.map((flow) => (
          <div
            key={flow.id}
            onClick={() => onSelect(flow.id)}
            className={`group flex items-center gap-2 px-2 py-2 rounded-md cursor-pointer transition-colors text-sm ${
              selectedFlowId === flow.id
                ? 'bg-blue-50 border border-blue-200'
                : 'hover:bg-gray-50 border border-transparent'
            }`}
          >
            {/* Active indicator */}
            <div
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                flow.isActive ? 'bg-green-500' : 'bg-gray-300'
              }`}
              title={flow.isActive ? 'Activ' : 'Inactiv'}
            />
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900 truncate">{flow.name}</div>
              <div className="text-[10px] text-gray-400">
                {flow.nodes.length} noduri
              </div>
            </div>
            {/* Actions on hover */}
            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(flow.id);
                }}
                className="p-1 text-gray-400 hover:text-blue-500 rounded"
                title="Duplica"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <path d="M9 3V2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1" />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(flow.id);
                }}
                className="p-1 text-gray-400 hover:text-red-500 rounded"
                title="Sterge"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 3h8M4 3V2h4v1M4 5v4M8 5v4M3 3l.5 7h5l.5-7" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="border-t pt-2 mt-2 space-y-1.5">
        <button
          onClick={onCreate}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <rect x="5" y="1" width="2" height="10" rx="1" />
            <rect x="1" y="5" width="10" height="2" rx="1" />
          </svg>
          Flow nou
        </button>
        <button
          onClick={onMigrate}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50 rounded-md transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M1 6h10M8 3l3 3-3 3" />
          </svg>
          Importa config veche
        </button>
      </div>
    </div>
  );
}
