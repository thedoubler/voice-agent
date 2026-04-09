import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '@/app/types/flow';
import { nodeColors, baseNodeStyle } from './nodeStyles';

const c = nodeColors.question;

const responseLabels: Record<string, string> = {
  free_text: 'Text liber',
  yes_no: 'Da / Nu',
  choice: 'Alegere',
};

export default function QuestionNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  const isYesNo = d.responseType === 'yes_no';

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
            background: '#dbeafe',
            padding: '1px 6px',
            borderRadius: 4,
          }}
        >
          {c.badge}
        </span>
        <span style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{d.label}</span>
        {d.responseType && (
          <span style={{ fontSize: 10, color: '#9ca3af', background: '#f3f4f6', padding: '1px 4px', borderRadius: 3 }}>
            {responseLabels[d.responseType] || d.responseType}
          </span>
        )}
      </div>
      {d.text && (
        <div style={{ color: '#6b7280', fontSize: 12, fontStyle: 'italic' }}>
          &ldquo;{d.text}&rdquo;
        </div>
      )}
      {isYesNo ? (
        <>
          <Handle
            type="source"
            position={Position.Bottom}
            id="yes"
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
              left: 'calc(30% - 8px)',
              fontSize: 9,
              color: '#16a34a',
              fontWeight: 600,
            }}
          >
            DA
          </div>
          <Handle
            type="source"
            position={Position.Bottom}
            id="no"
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
              left: 'calc(70% - 6px)',
              fontSize: 9,
              color: '#dc2626',
              fontWeight: 600,
            }}
          >
            NU
          </div>
        </>
      ) : (
        <Handle
          type="source"
          position={Position.Bottom}
          style={{ background: c.handle, width: 10, height: 10 }}
        />
      )}
    </div>
  );
}
