import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '@/app/types/flow';
import { nodeColors, baseNodeStyle } from './nodeStyles';

const c = nodeColors.end;

export default function EndNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      style={{
        ...baseNodeStyle,
        background: c.bg,
        borderColor: selected ? '#3b82f6' : c.border,
        textAlign: 'center',
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: c.handle, width: 10, height: 10 }}
      />
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, color: '#9ca3af' }}>
        {c.badge}
      </div>
      {d.text && (
        <div style={{ color: '#6b7280', fontSize: 12, fontStyle: 'italic', marginTop: 2 }}>
          &ldquo;{d.text}&rdquo;
        </div>
      )}
    </div>
  );
}
