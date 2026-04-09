import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '@/app/types/flow';
import { nodeColors, baseNodeStyle } from './nodeStyles';

const c = nodeColors.greeting;

export default function GreetingNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      style={{
        ...baseNodeStyle,
        background: c.bg,
        borderColor: selected ? '#3b82f6' : c.border,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: c.handle, width: 10, height: 10 }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: 1,
            color: c.text,
            background: '#dcfce7',
            padding: '1px 6px',
            borderRadius: 4,
          }}
        >
          {c.badge}
        </span>
        <span style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{d.label}</span>
      </div>
      {d.text && (
        <div style={{ color: '#6b7280', fontSize: 12, fontStyle: 'italic' }}>
          &ldquo;{d.text}&rdquo;
        </div>
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: c.handle, width: 10, height: 10 }}
      />
    </div>
  );
}
