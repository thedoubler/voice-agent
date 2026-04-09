import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { nodeColors, baseNodeStyle } from './nodeStyles';

const c = nodeColors.start;

export default function StartNode({ selected }: NodeProps) {
  return (
    <div
      style={{
        ...baseNodeStyle,
        background: c.bg,
        borderColor: selected ? '#3b82f6' : c.border,
        color: c.text,
        textAlign: 'center',
        minWidth: 120,
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, opacity: 0.7 }}>
        {c.badge}
      </div>
      <div style={{ marginTop: 2, fontSize: 16 }}>&#9654;</div>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: c.handle, width: 10, height: 10 }}
      />
    </div>
  );
}
