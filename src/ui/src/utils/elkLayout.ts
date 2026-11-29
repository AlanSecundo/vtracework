import ELK from 'elkjs/lib/elk.bundled.js';
import type { Node, Edge } from '@xyflow/react';

const elk = new ELK();

export interface LayoutNodeInput extends Node {
  width?: number;
  height?: number;
  layerOrder?: number;
}

export async function layoutElements(
  nodes: LayoutNodeInput[],
  edges: Edge[],
  direction: 'DOWN' | 'RIGHT' = 'DOWN'
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  if (nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const isHorizontal = direction === 'RIGHT';

  const graph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': direction,
      'elk.partitioning.activate': isHorizontal ? 'false' : 'true',
      'elk.spacing.nodeNode': isHorizontal ? '50' : '70',
      'elk.layered.spacing.nodeNodeBetweenLayers': isHorizontal ? '90' : '100',
      'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
      'elk.edgeRouting': 'SPLINES',
    },
    children: nodes.map((node) => ({
      id: node.id,
      width: node.width ?? 300,
      height: node.height ?? 170,
      layoutOptions:
        !isHorizontal && node.layerOrder !== undefined
          ? { 'elk.partitioning.partition': String(node.layerOrder) }
          : undefined,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  };

  const layoutedGraph = await elk.layout(graph);

  const layoutedNodes: Node[] = nodes.map((node) => {
    const elkNode = layoutedGraph.children?.find((n) => n.id === node.id);
    return {
      ...node,
      position: {
        x: elkNode?.x ?? 0,
        y: elkNode?.y ?? 0,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}