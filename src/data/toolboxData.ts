export type ToolboxIconKind =
  | 'adobe'
  | 'blender'
  | 'flstudio'
  | '3dsmax'
  | 'roblox'
  | 'unreal'
  | 'unity'
  | 'figma'
  | 'davinci';

export interface ToolboxItem {
  id: string;
  name: string;
  shortCode: string;
  discipline: string;
  kind: ToolboxIconKind;
  bgColor: string;
  accentColor: string;
  borderColor: string;
}

/**
 * Curated studio software stack:
 * Complete Adobe Creative Cloud suite + Blender, FL Studio, 3ds Max,
 * Roblox Studio, Unreal Engine, Unity, Figma, and DaVinci Resolve.
 */
export const STUDIO_TOOLBOX_ITEMS: readonly ToolboxItem[] = [
  // Complete Adobe Creative Suite
  {
    id: 'ps',
    name: 'Adobe Photoshop',
    shortCode: 'Ps',
    discipline: 'Imaging & Retouching',
    kind: 'adobe',
    bgColor: '#001E36',
    accentColor: '#31A8FF',
    borderColor: '#1E5B8A',
  },
  {
    id: 'ai',
    name: 'Adobe Illustrator',
    shortCode: 'Ai',
    discipline: 'Vector & Brand Identity',
    kind: 'adobe',
    bgColor: '#330000',
    accentColor: '#FF9A00',
    borderColor: '#7A3E00',
  },
  {
    id: 'ae',
    name: 'Adobe After Effects',
    shortCode: 'Ae',
    discipline: 'Motion Graphics & VFX',
    kind: 'adobe',
    bgColor: '#00005B',
    accentColor: '#9999FF',
    borderColor: '#3D3D99',
  },
  {
    id: 'pr',
    name: 'Adobe Premiere Pro',
    shortCode: 'Pr',
    discipline: 'Cinema Video Editing',
    kind: 'adobe',
    bgColor: '#00005B',
    accentColor: '#B589FF',
    borderColor: '#48348A',
  },
  {
    id: 'id',
    name: 'Adobe InDesign',
    shortCode: 'Id',
    discipline: 'Editorial & Print',
    kind: 'adobe',
    bgColor: '#49021F',
    accentColor: '#FF3366',
    borderColor: '#8B1E47',
  },
  {
    id: 'lr',
    name: 'Adobe Lightroom',
    shortCode: 'Lr',
    discipline: 'Color Grading & Photo',
    kind: 'adobe',
    bgColor: '#001E36',
    accentColor: '#31A8FF',
    borderColor: '#1A527D',
  },
  {
    id: 'au',
    name: 'Adobe Audition',
    shortCode: 'Au',
    discipline: 'Audio Mastering',
    kind: 'adobe',
    bgColor: '#00005B',
    accentColor: '#9999FF',
    borderColor: '#38388C',
  },
  {
    id: 'xd',
    name: 'Adobe XD',
    shortCode: 'Xd',
    discipline: 'UI/UX Prototyping',
    kind: 'adobe',
    bgColor: '#470137',
    accentColor: '#FF61F6',
    borderColor: '#8C2A86',
  },
  {
    id: 'st',
    name: 'Adobe Substance 3D',
    shortCode: 'St',
    discipline: 'PBR Materials & Lookdev',
    kind: 'adobe',
    bgColor: '#1B2D12',
    accentColor: '#9BE524',
    borderColor: '#4A751C',
  },
  // 3D, Audio & Game Engines explicitly requested
  {
    id: 'blender',
    name: 'Blender',
    shortCode: 'BL',
    discipline: '3D Modeling & Cycles',
    kind: 'blender',
    bgColor: '#17110C',
    accentColor: '#EA7600',
    borderColor: '#593418',
  },
  {
    id: '3dsmax',
    name: 'Autodesk 3ds Max',
    shortCode: '3ds',
    discipline: 'ArchViz & 3D Assets',
    kind: '3dsmax',
    bgColor: '#081D21',
    accentColor: '#0696D7',
    borderColor: '#185468',
  },
  {
    id: 'flstudio',
    name: 'FL Studio',
    shortCode: 'FL',
    discipline: 'Sound Design & Scores',
    kind: 'flstudio',
    bgColor: '#1D120A',
    accentColor: '#FF7A1A',
    borderColor: '#663414',
  },
  {
    id: 'roblox',
    name: 'Roblox Studio',
    shortCode: 'RBX',
    discipline: 'Interactive Worlds & Luau',
    kind: 'roblox',
    bgColor: '#0C1726',
    accentColor: '#00A2FF',
    borderColor: '#1B4B78',
  },
  {
    id: 'unreal',
    name: 'Unreal Engine',
    shortCode: 'UE',
    discipline: 'Real-Time 3D & Cinematics',
    kind: 'unreal',
    bgColor: '#111216',
    accentColor: '#F5F1E8',
    borderColor: '#3A3E4A',
  },
  {
    id: 'unity',
    name: 'Unity',
    shortCode: 'UN',
    discipline: 'Games & WebGL/XR',
    kind: 'unity',
    bgColor: '#111216',
    accentColor: '#E5E7EB',
    borderColor: '#3A3E4A',
  },
  // Core studio companions
  {
    id: 'figma',
    name: 'Figma',
    shortCode: 'Fg',
    discipline: 'Interface Systems',
    kind: 'figma',
    bgColor: '#121217',
    accentColor: '#F24E1E',
    borderColor: '#32323D',
  },
  {
    id: 'davinci',
    name: 'DaVinci Resolve',
    shortCode: 'DR',
    discipline: 'Cinema Finishing & Color',
    kind: 'davinci',
    bgColor: '#101218',
    accentColor: '#E6B85C',
    borderColor: '#323642',
  },
] as const;
