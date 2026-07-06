import AccountTreeRounded from '@mui/icons-material/AccountTreeRounded';
import ApiRounded from '@mui/icons-material/ApiRounded';
import CallSplitRounded from '@mui/icons-material/CallSplitRounded';
import FlagRounded from '@mui/icons-material/FlagRounded';
import HelpOutlineRounded from '@mui/icons-material/HelpOutlineRounded';
import ScheduleRounded from '@mui/icons-material/ScheduleRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import { Box, Chip, Typography } from '@mui/material';
import { Background, Controls, Handle, MiniMap, Position, ReactFlow, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { ComponentType } from 'react';
import type { AutomationFlow, NodeType } from '../../types/api';
import { toGraphElements } from './graph-elements';

interface NodeData extends Record<string, unknown> { label: string; nodeType: NodeType; config: Record<string, unknown> }

const visual: Record<NodeType, { color: string; surface: string; icon: ComponentType<{ fontSize?: 'small' }> }> = {
  TRIGGER: { color: '#087a5b', surface: '#e7faf3', icon: FlagRounded },
  SEND_MESSAGE: { color: '#3468c0', surface: '#edf4ff', icon: SendRounded },
  ASK_QUESTION: { color: '#5d52d6', surface: '#f0eeff', icon: HelpOutlineRounded },
  CONDITION: { color: '#a35500', surface: '#fff5e8', icon: CallSplitRounded },
  API_CALL: { color: '#7644a3', surface: '#f6edff', icon: ApiRounded },
  ASSIGN_TEAM: { color: '#006875', surface: '#e8f8fa', icon: AccountTreeRounded },
  WAIT: { color: '#785e00', surface: '#fff8d8', icon: ScheduleRounded },
  END: { color: '#58645f', surface: '#f0f3f2', icon: FlagRounded },
};

function CopilotNode({ data }: NodeProps) {
  const value = data as NodeData;
  const item = visual[value.nodeType];
  const Icon = item.icon;
  return (
    <Box sx={{ width: 220, bgcolor: 'white', border: '1px solid', borderColor: '#dce3e0', borderTop: `4px solid ${item.color}`, borderRadius: 2, boxShadow: '0 8px 24px rgba(14, 40, 31, .09)', p: 1.5 }}>
      {value.nodeType !== 'TRIGGER' && <Handle type="target" position={Position.Left} style={{ background: item.color }} />}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Box sx={{ display: 'grid', placeItems: 'center', width: 30, height: 30, borderRadius: 1.2, color: item.color, bgcolor: item.surface }}><Icon fontSize="small" /></Box>
        <Box minWidth={0}><Chip label={value.nodeType.replace('_', ' ')} size="small" sx={{ height: 18, fontSize: 9, bgcolor: item.surface, color: item.color }} /><Typography fontSize={13} fontWeight={700} noWrap mt={0.3}>{value.label}</Typography></Box>
      </Box>
      {value.nodeType !== 'END' && <Handle type="source" position={Position.Right} style={{ background: item.color }} />}
    </Box>
  );
}

const nodeTypes = { copilot: CopilotNode };

export function FlowCanvas({ flow }: { flow: AutomationFlow }) {
  const elements = toGraphElements(flow);
  return (
    <Box sx={{ height: { xs: 480, lg: 'calc(100vh - 190px)' }, minHeight: 480, bgcolor: '#f9fbfa' }} aria-label="Automation flow canvas">
      <ReactFlow nodes={elements.nodes} edges={elements.edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.25 }} nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={0.25} maxZoom={1.8}>
        <Background color="#dce5e1" gap={22} size={1.2} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable nodeColor={(item) => visual[(item.data?.nodeType as NodeType | undefined) ?? 'END'].color} maskColor="rgba(236,243,240,.7)" />
      </ReactFlow>
    </Box>
  );
}
