import type {
  DevelopingWorkItem,
  GraphicWorkItem,
  PortfolioData,
  VideoWorkItem,
} from './portfolioTypes';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export interface ParsedVideoSource {
  kind: 'embed' | 'native' | 'procedural';
  src?: string;
}

export const INITIAL_PORTFOLIO_DATA: PortfolioData = {
  graphic: [
    {
      id: 'gfx-celestial',
      title: 'Astrolabe & Golden Ratio',
      subtitle: 'Sacred Geometry Visual Identity',
      year: '2025',
      category: 'Brand Identity',
      description:
        'A renaissance-inspired brand universe built around Fibonacci proportions, hand-inked brass compass emblems, and luminous obsidian-and-gold editorial typography.',
      artPreset: 'celestial',
      accentColor: '#e6b85c',
    },
    {
      id: 'gfx-cathedral',
      title: 'Lumina Cathedral Monograph',
      subtitle: 'Editorial & Print Art Direction',
      year: '2025',
      category: 'Art Direction',
      description:
        'Collector-grade print monograph celebrating stained-glass optics, architectural engraving, and nocturnal chromatic balance across 180 folio pages.',
      artPreset: 'cathedral',
      accentColor: '#4f86f7',
    },
    {
      id: 'gfx-alchemist',
      title: 'Obsidian Alchemist',
      subtitle: 'Packaging & Emblem Design',
      year: '2024',
      category: 'Packaging',
      description:
        'Bespoke apothecary packaging combining foil-stamped gothic crests, apothecary serif lettering, and hand-drawn botanical plates.',
      artPreset: 'alchemist',
      accentColor: '#d9483b',
    },
    {
      id: 'gfx-botanical',
      title: 'Nocturne Herbarium',
      subtitle: 'Illustrated Poster Series',
      year: '2024',
      category: 'Illustration',
      description:
        'Limited-edition screen-printed botanical series exploring twilight flora emerging through weathered cathedral masonry.',
      artPreset: 'botanical',
      accentColor: '#3eb889',
    },
  ],
  developing: [
    {
      id: 'dev-sanctuary-webgl',
      title: 'Nocturne Spatial Optics Engine',
      role: 'Lead Creative Developer',
      year: '2025',
      stack: ['TypeScript', 'Three.js', 'GLSL Shaders', 'React'],
      description:
        'Real-time WebGL architectural renderer simulating stained-glass chromatic refraction, volumetric crepuscular rays, cloth banner physics, and localized 3D cursor wind fields at 60 FPS.',
      artPreset: 'shader',
      repoUrl: 'https://github.com',
      liveUrl: 'https://example.com',
    },
    {
      id: 'dev-chronicle-system',
      title: 'Aether Design & Component Core',
      role: 'Full-Stack Architect',
      year: '2025',
      stack: ['React 19', 'Node.js', 'WebSockets', 'Tailwind'],
      description:
        'Modular studio platform powering live collaborative spatial whiteboards, sub-16ms state synchronization, and accessible keyboard-first tooling.',
      artPreset: 'architecture',
      repoUrl: 'https://github.com',
    },
    {
      id: 'dev-clockwork-sim',
      title: 'Horologium Physics Kernel',
      role: 'Graphics & Systems Developer',
      year: '2024',
      stack: ['TypeScript', 'WebGL2', 'Verlet Physics', 'Audio API'],
      description:
        'Deterministic constraint-based simulation engine built for interactive kinetic sculptures, mechanical gear assemblies, and tactile cloth dynamics.',
      artPreset: 'engine',
      repoUrl: 'https://github.com',
    },
  ],
  video: [
    {
      id: 'vid-eclipse',
      title: 'Solstice in Obsidian',
      client: 'Nocturne Film Lab',
      year: '2025',
      duration: '00:18',
      role: 'Lead Editor & Colorist',
      description:
        'Atmospheric title sequence blending slow-shutter chiaroscuro cinematography, golden light flares, and taut rhythmic sound-sync cuts.',
      reelPreset: 'eclipse',
      accentColor: '#e6b85c',
    },
    {
      id: 'vid-cathedral',
      title: 'Prism & Shadow — Commercial Cut',
      client: 'Atelier Aurelia',
      year: '2025',
      duration: '00:20',
      role: 'Director’s Cut & Grade',
      description:
        'High-contrast luxury brand film edited with musical cadence, stained-glass prism transitions, and filmic 35mm halation grading.',
      reelPreset: 'cathedral',
      accentColor: '#5690ff',
    },
    {
      id: 'vid-kinetic',
      title: 'Chronicle Motion Reel',
      client: 'Selected Works',
      year: '2024',
      duration: '00:16',
      role: 'Montage & Motion Design',
      description:
        'Fast-paced kinetic showreel highlighting match-cuts, architectural typography animations, and bold crimson-and-gold visual pacing.',
      reelPreset: 'kinetic',
      accentColor: '#e04f47',
    },
  ],
};

/**
 * Safely parses a user-supplied video URL into either an embeddable YouTube/Vimeo player,
 * a native HTML5 video source (mp4/webm/blob/idb), or procedural demo fallback.
 */
export function parseVideoSource(rawUrl?: string): ParsedVideoSource {
  const url = (rawUrl ?? '').trim();
  if (!url) {
    return { kind: 'procedural' };
  }

  // YouTube watch / short / embed links
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/
  );
  if (ytMatch) {
    return {
      kind: 'embed',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
    };
  }

  // Vimeo links
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  if (vimeoMatch) {
    return {
      kind: 'embed',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Safe native URLs (https, http, blob, data:video)
  if (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('blob:') ||
    url.startsWith('data:video/')
  ) {
    return { kind: 'native', src: url };
  }

  return { kind: 'procedural' };
}

export function validateGraphicInput(input: {
  title: string;
  description: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 2) {
    errors.title = 'Please enter a project title (at least 2 characters).';
  }
  if (input.description.trim().length < 8) {
    errors.description = 'Please write a short description (at least 8 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateDevelopingInput(input: {
  title: string;
  description: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 2) {
    errors.title = 'Please enter a project title (at least 2 characters).';
  }
  if (input.description.trim().length < 8) {
    errors.description = 'Please write a project description (at least 8 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateVideoInput(input: {
  title: string;
  description: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 2) {
    errors.title = 'Please enter a video title (at least 2 characters).';
  }
  if (input.description.trim().length < 8) {
    errors.description = 'Please write a video description (at least 8 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function addGraphicItem(data: PortfolioData, item: GraphicWorkItem): PortfolioData {
  return { ...data, graphic: [...data.graphic, item] };
}

export function removeGraphicItem(data: PortfolioData, id: string): PortfolioData {
  return { ...data, graphic: data.graphic.filter((x) => x.id !== id) };
}

export function addDevelopingItem(data: PortfolioData, item: DevelopingWorkItem): PortfolioData {
  return { ...data, developing: [...data.developing, item] };
}

export function removeDevelopingItem(data: PortfolioData, id: string): PortfolioData {
  return { ...data, developing: data.developing.filter((x) => x.id !== id) };
}

export function addVideoItem(data: PortfolioData, item: VideoWorkItem): PortfolioData {
  return { ...data, video: [...data.video, item] };
}

export function removeVideoItem(data: PortfolioData, id: string): PortfolioData {
  return { ...data, video: data.video.filter((x) => x.id !== id) };
}
