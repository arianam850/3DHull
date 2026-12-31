import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMusicNotePose,
  stepMusicNotePool,
  type MusicNoteParticle,
} from './gramophonePhysics';

function makeNote(overrides: Partial<MusicNoteParticle> = {}): MusicNoteParticle {
  return {
    age: 0,
    lifetime: 4.0,
    phase: 0.4,
    swayRadius: 0.24,
    riseSpeed: 0.55,
    driftX: 0.12,
    driftZ: 0.08,
    glyphIndex: 0,
    colorIndex: 0,
    active: true,
    ...overrides,
  };
}

test('musical note rises upward, peaks opacity mid-flight, and fades cleanly to zero at end', () => {
  const start = evaluateMusicNotePose(makeNote({ age: 0 }), 1.0, 1.0);
  const mid = evaluateMusicNotePose(makeNote({ age: 1.6 }), 2.6, 1.0);
  const end = evaluateMusicNotePose(makeNote({ age: 4.0 }), 5.0, 1.0);

  assert.equal(start.opacity, 0);
  assert.ok(mid.y > start.y + 0.7, 'Note should rise smoothly above horn mouth');
  assert.ok(mid.opacity > 0.9, 'Mid-flight note should be clearly visible');
  assert.ok(end.y > mid.y, 'Note should keep rising until expiration');
  assert.equal(end.opacity, 0, 'Expired note must fade completely to zero');
});

test('muting scales note opacity down and stops respawning once active notes expire', () => {
  const notes = [
    makeNote({ age: 3.8, lifetime: 4.0, active: true }),
    makeNote({ age: 1.0, lifetime: 4.0, active: true }),
  ];

  const mutedPose = evaluateMusicNotePose(notes[1], 2.0, 0);
  assert.equal(mutedPose.opacity, 0);

  // While playing, expired notes wrap around and stay active
  const activePlaying = stepMusicNotePool(notes, 0.5, true);
  assert.equal(activePlaying, 2);

  // When muted, once a note passes its lifetime it deactivates instead of respawning
  notes[0].age = 3.9;
  const activeMuted = stepMusicNotePool(notes, 0.5, false);
  assert.equal(activeMuted, 1);
  assert.equal(notes[0].active, false);
});
