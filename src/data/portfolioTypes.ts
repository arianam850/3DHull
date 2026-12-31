export type DisciplineRoomId = 'corridor' | 'library' | 'mirror';

export interface GraphicWorkItem {
  id: string;
  title: string;
  subtitle: string;
  year: string;
  category: string;
  description: string;
  /** Either an uploaded media key (`idb:...`), an http(s)/data URL, or a built-in procedural artwork preset */
  imageUrl?: string;
  artPreset?: 'celestial' | 'alchemist' | 'cathedral' | 'botanical' | 'heraldry' | 'monolith';
  accentColor: string;
}

export interface DevelopingWorkItem {
  id: string;
  title: string;
  role: string;
  year: string;
  stack: string[];
  description: string;
  imageUrl?: string;
  videoUrl?: string;
  liveUrl?: string;
  repoUrl?: string;
  artPreset?: 'shader' | 'engine' | 'architecture' | 'network';
}

export interface VideoWorkItem {
  id: string;
  title: string;
  client: string;
  year: string;
  duration: string;
  role: string;
  description: string;
  /** Optional real video file (`idb:...`), direct MP4/WebM URL, or YouTube/Vimeo link */
  videoUrl?: string;
  posterUrl?: string;
  /** Procedural animated reel style when no external/uploaded video file is attached */
  reelPreset?: 'eclipse' | 'cathedral' | 'kinetic';
  accentColor: string;
}

export interface PortfolioData {
  graphic: GraphicWorkItem[];
  developing: DevelopingWorkItem[];
  video: VideoWorkItem[];
}
