import React, { useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTheme } from '../../context/ThemeContext';

interface FlowData {
  nodes: { id: string; label: string; type?: string }[];
  edges: { source: string; target: string; type?: string }[];
}

export const FlowRenderer: React.FC<{ data: string }> = ({ data }) => {
  const { theme } = useTheme();

  const parsedData: FlowData = useMemo(() => {
    try {
      const parsed = JSON.parse(data);
      // Normalize data-flow plugin format (steps/transitions) to React Flow format (nodes/edges)
      const nodes = parsed.nodes || parsed.steps || [];
      const edges = parsed.edges || parsed.transitions || [];
      
      // Ensure edges use 'source', 'target', and 'id' keys
      const normalizedEdges = edges.map((e: any, idx: number) => ({
        ...e,
        id: e.id || `edge-${idx}`,
        source: e.source || e.from || String(idx),
        target: e.target || e.to || String(idx)
      }));

      return { nodes, edges: normalizedEdges };
    } catch (e) {
      return { nodes: [], edges: [] };
    }
  }, [data]);

  // Layouting function could be added here (e.g. using dagre), 
  // but for now we arrange nodes in a basic grid or rely on a layout algorithm
  const initialNodes = useMemo(() => {
    return parsedData.nodes.map((node: any, i) => ({
      id: String(node.id),
      position: { x: (i % 3) * 250, y: Math.floor(i / 3) * 100 },
      data: { label: node.label || node.description || node.details || node.id || `Node ${i}` },
      style: {
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f8fafc' : '#0f172a',
        border: `1px solid ${theme === 'dark' ? '#334155' : '#cbd5e1'}`,
        borderRadius: '8px',
        padding: '10px',
        fontSize: '12px',
        fontWeight: 'bold',
        minWidth: '150px',
        textAlign: 'center' as const,
      },
    }));
  }, [parsedData, theme]);

  const initialEdges = useMemo(() => {
    return parsedData.edges.map((edge, i) => ({
      id: `e${i}-${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      label: edge.type,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: theme === 'dark' ? '#94a3b8' : '#64748b',
      },
      style: {
        stroke: theme === 'dark' ? '#475569' : '#94a3b8',
        strokeWidth: 2,
      },
      labelStyle: { fill: theme === 'dark' ? '#cbd5e1' : '#475569', fontSize: 10, fontWeight: 700 },
      labelBgStyle: { fill: theme === 'dark' ? '#0f172a' : '#f8fafc' },
      animated: true,
    }));
  }, [parsedData, theme]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  if (!parsedData.nodes.length) {
    return <div className="text-slate-500">No flow data available.</div>;
  }

  return (
    <div className="w-full h-full rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        colorMode={theme === 'dark' ? 'dark' : 'light'}
      >
        <Controls />
        <MiniMap zoomable pannable />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
      </ReactFlow>
    </div>
  );
};
