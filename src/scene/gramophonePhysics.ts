export interface MusicNoteParticle {
  age: number;
  lifetime: number;
  phase: number;
  swayRadius: number;
  riseSpeed: number;
  driftX: number;
  driftZ: number;
  glyphIndex: number; // 0 = eighth note, 1 = beamed notes, 2 = treble clef
  colorIndex: number;
  active: boolean;
}

export interface MusicNotePose {
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  rotationZ: number;
}

/**
 * Computes the local-space floating trajectory, gentle spiral drift, scale bloom,
 * and smooth fade-in / fade-out opacity of a colorful musical note emerging from
 * the antique gramophone's brass horn mouth.
 */
export function evaluateMusicNotePose(
  note: MusicNoteParticle,
  elapsedSec: number,
  mutedFade: number // 0 = silent/faded out, 1 = actively playing
): MusicNotePose {
  const norm = Math.max(0, Math.min(1, note.age / Math.max(0.01, note.lifetime)));

  // Smooth rise along curved acoustic arc upward from horn mouth
  const y = norm * note.riseSpeed * note.lifetime;
  const swirl = Math.sin(elapsedSec * 1.9 + note.phase + norm * 4.5) * note.swayRadius * (0.25 + norm);
  const cross = Math.cos(elapsedSec * 1.45 + note.phase * 1.3 + norm * 3.8) * note.swayRadius * 0.65 * norm;

  const x = note.driftX * norm + swirl;
  const z = note.driftZ * norm + cross;

  // Quick gentle bloom out of the horn, then graceful dissipation near top
  const fadeIn = Math.min(1, norm / 0.16);
  const fadeOut = norm > 0.58 ? Math.max(0, 1 - (norm - 0.58) / 0.42) : 1;
  const opacity = fadeIn * fadeOut * fadeOut * Math.max(0, Math.min(1, mutedFade));

  const scale = 0.22 + norm * 0.34;
  const rotationZ = Math.sin(elapsedSec * 2.2 + note.phase) * 0.26;

  return { x, y, z, scale, opacity, rotationZ };
}

/**
 * Advances a musical note particle pool by dt seconds.
 * When `isPlaying` is true, expired notes respawn continuously from the horn mouth.
 * When muted, active notes finish floating upward and fade smoothly away without respawning.
 */
export function stepMusicNotePool(
  notes: MusicNoteParticle[],
  dt: number,
  isPlaying: boolean
): number {
  let visibleCount = 0;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (!n.active) {
      if (isPlaying) {
        n.age += dt;
        if (n.age >= 0) {
          n.active = true;
          n.age = 0;
        }
      }
      continue;
    }

    n.age += dt;
    if (n.age >= n.lifetime) {
      if (isPlaying) {
        n.age = n.age % n.lifetime;
      } else {
        n.active = false;
        n.age = -0.35 * (i % 5);
        continue;
      }
    }

    if (n.active) visibleCount++;
  }
  return visibleCount;
}
