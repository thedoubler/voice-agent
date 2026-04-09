import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '@/app/types/flow';
import { nodeColors, baseNodeStyle } from './nodeStyles';

const c = nodeColors.condition;

const opLabels: Record<string, string> = {
  equals: '=',
  contains: 'contine',
  not_equals: '!=',
};

export default function ConditionNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  const varName = d.variable || '?';
  const op = d.operator || 'equals';
  const val = d.value || '?';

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
            background: '#ede9fe',
            padding: '1px 6px',
            borderRadius: 4,
          }}
        >
          {c.badge}
        </span>
        <span style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{d.label}</span>
      </div>
      <div style={{ color: '#6b7280', fontSize: 12, fontFamily: 'monospace' }}>
        {varName} {opLabels[op] || op} &ldquo;{val}&rdquo;
      </div>
      {/* True handle (left-bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="true"
        style={{
          background: '#16a34a',
          width: 10,
          height: 10,
          left: '30%',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -18,
          left: 'calc(30% - 12px)',
          fontSize: 9,
          color: '#16a34a',
          fontWeight: 600,
        }}
      >
        TRUE
      </div>
      {/* False handle (right-bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="false"
        style={{
          background: '#dc2626',
          width: 10,
          height: 10,
          left: '70%',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -18,
          left: 'calc(70% - 14px)',
          fontSize: 9,
          color: '#dc2626',
          fontWeight: 600,
        }}
      >
        FALSE
      </div>
    </div>
  );
}
