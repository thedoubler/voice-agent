"use client";

import React from 'react';
import { nodeColors } from './nodes/nodeStyles';
import type { FlowNodeType } from '@/app/types/flow';

const paletteItems: { type: FlowNodeType; label: string; icon: string }[] = [
  { type: 'greeting', label: 'Salutare', icon: '\u25B6' },
  { type: 'question', label: 'Intrebare', icon: '?' },
  { type: 'message', label: 'Mesaj', icon: '\u25C6' },
  { type: 'condition', label: 'Conditie', icon: '\u25C7' },
  { type: 'end', label: 'Sfarsit', icon: '\u25A0' },
];

interface NodePaletteProps {
  className?: string;
}

export default function NodePalette({ className }: NodePaletteProps) {
  const onDragStart = (event: React.DragEvent, nodeType: FlowNodeType) => {
    event.dataTransfer.setData('application/reactflow-nodetype', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className={className}>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
        Noduri
      </div>
      <div className="space-y-1.5">
        {paletteItems.map((item) => {
          const colors = nodeColors[item.type];
          return (
            <div
              key={item.type}
              draggable
              onDragStart={(e) => onDragStart(e, item.type)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border cursor-grab active:cursor-grabbing hover:shadow-sm transition-shadow"
              style={{
                borderColor: colors.border,
                background: colors.bg,
              }}
            >
              <span
                className="w-5 h-5 rounded flex items-center justify-center text-white text-xs font-bold"
                style={{ background: colors.border }}
              >
                {item.icon}
              </span>
              <span className="text-sm font-medium text-gray-800">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
