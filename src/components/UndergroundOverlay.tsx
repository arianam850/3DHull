import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type {
  DisciplineRoomId,
  PortfolioData,
  VideoWorkItem,
} from '../data/portfolioTypes';
import { parseVideoSource } from '../data/portfolioValidation';
import type { UiTranslations } from '../i18n/languages';
import type { MirrorScreenBounds } from '../scene/undergroundChambers';
import { renderGraphicArtworkCanvas } from '../scene/undergroundChambers';

interface UndergroundOverlayProps {
  activeChamber: DisciplineRoomId;
  portfolio: PortfolioData;
  resolvedMedia: Record<string, string>;
  corridorFocusedFrame: number | null;
  corridorWalkPct: number;
  corridorAtTerminus: boolean;
  bookPageIndex: number;
  mirrorBounds: MirrorScreenBounds;
  t: UiTranslations;
  dir: 'ltr' | 'rtl';
  showAdminControls?: boolean;
  onAscend: () => void;
  onOpenManager: (tab: DisciplineRoomId) => void;
  onWalkCorridor: (delta: number) => void;
  onSelectCorridorFrame: (index: number | null) => void;
  onTurnBookPage: (dir: -1 | 1) => void;
}

/**
 * Interactive animated procedural cinema canvas rendered inside the 3D Magic Mirror
 * whenever a showcase reel uses a built-in demo preset (zero dead URLs, real Play/Pause/Scrub!).
 */
const ProceduralMirrorReelPlayer: React.FC<{
  video: VideoWorkItem;
  playing: boolean;
  onTogglePlay: () => void;
}> = ({ video, playing, onTogglePlay }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const totalSec = 18;

  useEffect(() => {
    setElapsed(0);
  }, [video.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let localTime = elapsed;

    const drawFrame = (tSec: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const accent = video.accentColor || '#e6b85c';
      const preset = video.reelPreset || 'eclipse';

      ctx.fillStyle = '#07070c';
      ctx.fillRect(0, 0, w, h);

      // Filmic moving light sweep
      const sweepX = w * (0.5 + Math.sin(tSec * 0.75) * 0.32);
      const sweepY = h * (0.48 + Math.cos(tSec * 0.55) * 0.16);
      const grad = ctx.createRadialGradient(sweepX, sweepY, 16, sweepX, sweepY, w * 0.62);
      grad.addColorStop(0, `${accent}88`);
      grad.addColorStop(0.45, `${accent}24`);
      grad.addColorStop(1, 'rgba(6,6,11,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.48);

      if (preset === 'eclipse') {
        // Chiaroscuro solar eclipse rings & golden flare cuts
        const pulse = 1 + Math.sin(tSec * 2.2) * 0.06;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 86 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#050508';
        ctx.beginPath();
        ctx.arc(Math.sin(tSec * 0.9) * 18, 0, 74, 0, Math.PI * 2);
        ctx.fill();

        // Anamorphic horizontal lens streak
        const streak = ctx.createLinearGradient(-w * 0.45, 0, w * 0.45, 0);
        streak.addColorStop(0, 'rgba(230,184,92,0)');
        streak.addColorStop(0.5, `${accent}cc`);
        streak.addColorStop(1, 'rgba(230,184,92,0)');
        ctx.fillStyle = streak;
        ctx.fillRect(-w * 0.45, -2, w * 0.9, 4);
      } else if (preset === 'cathedral') {
        // Rotating stained-glass prism shards & chromatic flares
        const rays = 10;
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2 + tSec * 0.45;
          ctx.strokeStyle = i % 2 === 0 ? accent : '#f5f1e888';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
          ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
          ctx.stroke();
        }
        ctx.strokeStyle = '#e6b85c';
        ctx.lineWidth = 2;
        ctx.strokeRect(-90, -56, 180, 112);
      } else {
        // Kinetic editorial match-cut bars & geometric rhythm
        for (let i = -3; i <= 3; i++) {
          const barH = 42 + Math.abs(Math.sin(tSec * 2.8 + i * 0.7)) * 96;
          ctx.fillStyle = i === 0 ? accent : 'rgba(245,241,232,0.22)';
          ctx.fillRect(i * 38 - 10, -barH * 0.5, 20, barH);
        }
      }
      ctx.restore();

      // Subtle cinema letterbox bars & reel watermark
      ctx.fillStyle = 'rgba(4,4,8,0.85)';
      ctx.fillRect(0, 0, w, 28);
      ctx.fillRect(0, h - 28, w, 28);

      ctx.fillStyle = '#e6b85c';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'left';
      const mm = '00';
      const ss = String(Math.floor(tSec % totalSec)).padStart(2, '0');
      ctx.fillText(`REC · ${mm}:${ss} / ${video.duration || '00:18'}`, 16, 18);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#d8d2c6';
      ctx.fillText(video.client.toUpperCase(), w - 16, 18);
    };

    drawFrame(localTime);

    if (!playing) return;

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      localTime = (localTime + dt) % totalSec;
      drawFrame(localTime);
      setElapsed(localTime);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [video, playing]);

  const progressPct = Math.round((elapsed / totalSec) * 100);

  return (
    <div className="relative w-full h-full bg-[#06060b] overflow-hidden flex flex-col">
      <canvas
        ref={canvasRef}
        width={640}
        height={400}
        onClick={onTogglePlay}
        className="w-full h-full object-cover cursor-pointer"
      />
      {/* Overlay Play button when paused */}
      {!playing && (
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={`Play ${video.title}`}
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 hover:bg-black/28 transition-colors cursor-pointer"
        >
          <span className="flex items-center justify-center w-14 h-14 rounded-full bg-[#0B0B12]/90 border border-[#E6B85C]/70 text-[#F5F1E8] shadow-[0_0_32px_rgba(230,184,92,0.35)]">
            <Play className="w-6 h-6 ml-0.5 text-[#E6B85C]" aria-hidden={true} />
          </span>
          <span className="mt-2.5 text-xs font-medium tracking-[0.06em] uppercase text-[#F5F1E8]">
            {video.title}
          </span>
        </button>
      )}
      {/* Slim cinema playback bar */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-3 px-3 py-1.5 bg-[#07070d]/90 border-t border-white/10">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? `Pause ${video.title}` : `Play ${video.title}`}
          className="text-[#E6B85C] hover:text-[#F9E3B0] cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <div className="flex-1 h-1 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E6B85C] transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[#C8C2B8]">
          00:{String(Math.floor(elapsed)).padStart(2, '0')} / {video.duration}
        </span>
      </div>
    </div>
  );
};

/**
 * Renders a crisp preview image for a Graphic Work item inside the Frame Inspector modal
 * (uses uploaded image URL if present, otherwise draws the procedural museum plate).
 */
const GraphicPreviewPlate: React.FC<{
  item: PortfolioData['graphic'][number];
  resolvedUrl?: string;
}> = ({ item, resolvedUrl }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(() => resolvedUrl ?? null);

  useEffect(() => {
    if (resolvedUrl) {
      setDataUrl(resolvedUrl);
      return;
    }
    const c = renderGraphicArtworkCanvas(item, null);
    setDataUrl(c.toDataURL('image/png'));
  }, [item, resolvedUrl]);

  if (!dataUrl) {
    return (
      <div className="w-full h-72 rounded border border-[#E6B85C]/30 bg-[#0B0B11]" />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={item.title}
      className="w-full h-72 object-cover rounded border border-[#E6B85C]/30 bg-[#0B0B11]"
    />
  );
};

export const UndergroundOverlay: React.FC<UndergroundOverlayProps> = ({
  activeChamber,
  portfolio,
  resolvedMedia,
  corridorFocusedFrame,
  corridorWalkPct,
  corridorAtTerminus,
  bookPageIndex,
  mirrorBounds,
  t,
  dir,
  showAdminControls = false,
  onAscend,
  onOpenManager,
  onWalkCorridor,
  onSelectCorridorFrame,
  onTurnBookPage,
}) => {
  const [codexInspectorOpen, setCodexInspectorOpen] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [mirrorPlaying, setMirrorPlaying] = useState(false);

  // Keep activeVideoIndex in bounds if owner deletes a video
  useEffect(() => {
    if (activeVideoIndex >= portfolio.video.length) {
      setActiveVideoIndex(Math.max(0, portfolio.video.length - 1));
    }
  }, [portfolio.video.length, activeVideoIndex]);

  // Reset inspector when leaving room
  useEffect(() => {
    setCodexInspectorOpen(false);
    setMirrorPlaying(false);
  }, [activeChamber]);

  const roomTitle =
    activeChamber === 'corridor'
      ? t.corridorTitle
      : activeChamber === 'library'
        ? t.libraryTitle
        : t.mirrorTitle;

  const roomHint =
    activeChamber === 'corridor'
      ? t.corridorHint
      : activeChamber === 'library'
        ? t.libraryHint
        : t.mirrorHint;

  const activeGraphic =
    corridorFocusedFrame !== null ? portfolio.graphic[corridorFocusedFrame] : undefined;
  const activeBook = portfolio.developing[bookPageIndex];
  const activeVideo = portfolio.video[activeVideoIndex];

  const resolvedVideoSrc = activeVideo
    ? resolvedMedia[`vid:${activeVideo.id}`] || activeVideo.videoUrl
    : undefined;
  const parsedVideo = parseVideoSource(resolvedVideoSrc);

  const resolvedBookImg = activeBook
    ? resolvedMedia[`dev-img:${activeBook.id}`] ||
      (activeBook.imageUrl && !activeBook.imageUrl.startsWith('idb:') ? activeBook.imageUrl : undefined)
    : undefined;
  const resolvedBookVid = activeBook
    ? resolvedMedia[`dev-vid:${activeBook.id}`] ||
      (activeBook.videoUrl && !activeBook.videoUrl.startsWith('idb:') ? activeBook.videoUrl : undefined)
    : undefined;
  const parsedBookVid = parseVideoSource(resolvedBookVid);

  return (
    <div dir={dir} data-testid="underground-overlay" className="pointer-events-none fixed inset-0 z-20">
      {/* Unified Clean Top Chamber Bar */}
      <header
        className="pointer-events-auto fixed top-0 left-0 right-0 flex items-center justify-between gap-4 px-5 py-4 md:px-10 md:py-5"
        style={{
          background:
            'linear-gradient(to bottom, rgba(4,4,8,0.92) 0%, rgba(4,4,8,0.5) 75%, rgba(4,4,8,0) 100%)',
        }}
      >
        <div className="min-w-0">
          <h1 className="font-display text-xl md:text-2xl font-medium tracking-[0.04em] text-[#F5F1E8] truncate">
            {roomTitle}
          </h1>
          <p className="text-xs text-[#A8A196] truncate mt-0.5">{roomHint}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {showAdminControls && (
            <button
              type="button"
              data-testid="open-portfolio-manager-btn"
              onClick={() => onOpenManager(activeChamber)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F5E3BC] bg-[#16131C]/95 border border-[#E6B85C]/45 hover:border-[#E6B85C] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden={true} />
              <span>{t.managePortfolio}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="ascend-sanctuary-btn"
            onClick={onAscend}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F5F1E8] bg-[#101016]/95 border border-white/15 hover:border-[#E6B85C]/60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden={true} />
            <span>{t.ascendToSanctuary}</span>
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* CHAMBER 1: GRAPHIC DESIGN MEDIEVAL PICTURE CORRIDOR CONTROLS & CARD */}
      {/* ==================================================================== */}
      {activeChamber === 'corridor' && (
        <>
          {/* Selected Frame Museum Detail Card */}
          {activeGraphic && corridorFocusedFrame !== null && (
            <aside
              data-testid="corridor-frame-detail"
              className="pointer-events-auto fixed top-24 right-5 md:right-10 w-[min(400px,90vw)] max-h-[calc(100vh-180px)] overflow-y-auto bg-[#0A0A10]/96 border border-[#E6B85C]/35 rounded-lg p-5 shadow-[0_24px_60px_rgba(0,0,0,0.88)]"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#E6B85C]">
                    {activeGraphic.category} · {activeGraphic.year}
                  </span>
                  <h2 className="font-display text-2xl font-medium text-[#F5F1E8] mt-0.5">
                    {activeGraphic.title}
                  </h2>
                  {activeGraphic.subtitle && (
                    <p className="text-xs text-[#A8A196]">{activeGraphic.subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectCorridorFrame(null)}
                  aria-label="Close frame details"
                  className="p-1.5 text-[#A8A196] hover:text-[#F5F1E8] rounded border border-white/10 hover:border-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <GraphicPreviewPlate
                item={activeGraphic}
                resolvedUrl={
                  resolvedMedia[`gfx:${activeGraphic.id}`] ||
                  (activeGraphic.imageUrl && !activeGraphic.imageUrl.startsWith('idb:')
                    ? activeGraphic.imageUrl
                    : undefined)
                }
              />

              <p className="mt-4 text-sm leading-relaxed text-[#D2CCC1]">
                {activeGraphic.description}
              </p>

              <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  disabled={corridorFocusedFrame <= 0}
                  onClick={() => onSelectCorridorFrame(corridorFocusedFrame - 1)}
                  className="inline-flex items-center gap-1 text-xs text-[#E6B85C] disabled:opacity-35 hover:text-[#F9E3B0] cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Frame</span>
                </button>
                <span className="font-mono text-[11px] text-[#9E988E]">
                  {corridorFocusedFrame + 1} / {portfolio.graphic.length}
                </span>
                <button
                  type="button"
                  disabled={corridorFocusedFrame >= portfolio.graphic.length - 1}
                  onClick={() => onSelectCorridorFrame(corridorFocusedFrame + 1)}
                  className="inline-flex items-center gap-1 text-xs text-[#E6B85C] disabled:opacity-35 hover:text-[#F9E3B0] cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next Frame</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </aside>
          )}

          {/* Corridor Bottom Walk & Frame Quick-Jump Bar */}
          <div className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-[min(700px,92vw)]">
            {corridorAtTerminus && (
              <div
                data-testid="corridor-terminus-banner"
                className="px-4 py-1.5 text-xs text-[#F5E3BC] bg-[#14101A]/95 border border-[#E6B85C]/40 rounded-md"
              >
                {t.corridorTerminusNote}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 bg-[#0A0A10]/94 border border-white/12 rounded-md shadow-[0_18px_48px_rgba(0,0,0,0.85)]">
              <button
                type="button"
                onClick={() => onWalkCorridor(-3.2)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#E8E2D7] bg-[#14141D] border border-white/12 hover:border-[#E6B85C]/60 rounded cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Step Back</span>
              </button>

              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#E6B85C] transition-[width] duration-150"
                    style={{ width: `${corridorWalkPct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#A8A196]">
                  {portfolio.graphic.length} Frames
                </span>
              </div>

              <button
                type="button"
                onClick={() => onWalkCorridor(3.2)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#E8E2D7] bg-[#14141D] border border-white/12 hover:border-[#E6B85C]/60 rounded cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Walk Forward</span>
              </button>

              {portfolio.graphic.length > 0 && (
                <button
                  type="button"
                  data-testid="inspect-first-frame-btn"
                  onClick={() => onSelectCorridorFrame(corridorFocusedFrame ?? 0)}
                  className="px-3 py-1.5 text-xs font-medium text-[#E6B85C] border border-[#E6B85C]/35 hover:border-[#E6B85C] rounded cursor-pointer"
                >
                  Inspect Frame
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* CHAMBER 2: DEVELOPING UNDERGROUND LIBRARY 3D PAGE-TURNING BOOK HUD   */}
      {/* ==================================================================== */}
      {activeChamber === 'library' && (
        <>
          {/* Full Readable Codex Media & Story Modal (Text + Uploaded Image + Embedded/Uploaded Video!) */}
          {codexInspectorOpen && activeBook && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={activeBook.title}
              data-testid="codex-media-dialog"
              className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75"
            >
              <div className="w-[min(780px,95vw)] max-h-[86vh] overflow-y-auto bg-[#13100E] border border-[#C99C4A]/45 rounded-lg p-6 shadow-[0_28px_80px_rgba(0,0,0,0.92)]">
                <div className="flex items-start justify-between gap-4 border-b border-[#C99C4A]/20 pb-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#E6B85C]">
                      Folio {bookPageIndex + 1} of {portfolio.developing.length} · {activeBook.year}
                    </span>
                    <h2 className="font-display text-3xl font-medium text-[#F5EFE2] mt-1">
                      {activeBook.title}
                    </h2>
                    <p className="text-sm text-[#B8AE9E] mt-0.5">{activeBook.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCodexInspectorOpen(false)}
                    aria-label="Close codex page viewer"
                    className="p-2 text-[#B8AE9E] hover:text-[#F5EFE2] rounded border border-white/10 hover:border-[#E6B85C]/50 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stack tags */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {activeBook.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 text-xs font-mono text-[#E6B85C] bg-[#1E1915] border border-[#C99C4A]/30 rounded"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Media slots: Owner's photo AND/OR demo video */}
                {resolvedBookImg && (
                  <img
                    src={resolvedBookImg}
                    alt={activeBook.title}
                    className="mt-4 w-full max-h-80 object-cover rounded border border-[#C99C4A]/30"
                  />
                )}

                {parsedBookVid.kind === 'native' && parsedBookVid.src && (
                  <video
                    src={parsedBookVid.src}
                    controls
                    playsInline
                    className="mt-4 w-full max-h-80 rounded border border-[#C99C4A]/30 bg-black"
                  />
                )}
                {parsedBookVid.kind === 'embed' && parsedBookVid.src && (
                  <iframe
                    src={parsedBookVid.src}
                    title={activeBook.title}
                    allowFullScreen
                    className="mt-4 w-full aspect-video rounded border border-[#C99C4A]/30 bg-black"
                  />
                )}

                <p className="mt-5 text-sm md:text-base leading-relaxed text-[#DFD7C8]">
                  {activeBook.description}
                </p>

                {(activeBook.liveUrl || activeBook.repoUrl) && (
                  <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-3">
                    {activeBook.liveUrl && (
                      <a
                        href={activeBook.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#110E0B] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Live Project</span>
                      </a>
                    )}
                    {activeBook.repoUrl && (
                      <a
                        href={activeBook.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F5EFE2] bg-[#1C1815] border border-white/15 hover:border-[#E6B85C]/60 rounded-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#E6B85C]" />
                        <span>Source Code</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Library Bottom Page-Turning Controls */}
          <div className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-3 px-5 py-2.5 bg-[#0A090E]/94 border border-[#C99C4A]/30 rounded-md shadow-[0_18px_48px_rgba(0,0,0,0.85)] w-[min(740px,92vw)]">
            <button
              type="button"
              data-testid="book-prev-btn"
              disabled={bookPageIndex <= 0}
              onClick={() => onTurnBookPage(-1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#F5EFE2] bg-[#16131B] border border-white/12 hover:border-[#E6B85C]/60 disabled:opacity-35 rounded cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4 text-[#E6B85C]" />
              <span>Prev Page</span>
            </button>

            <div className="flex flex-col items-center px-2 min-w-[180px]">
              <span
                data-testid="book-page-label"
                className="font-display text-sm font-medium text-[#F5EFE2] truncate max-w-[240px]"
              >
                {activeBook?.title ?? 'Empty Codex'}
              </span>
              <span className="font-mono text-[11px] text-[#A8A196]">
                Page {portfolio.developing.length > 0 ? bookPageIndex + 1 : 0} of{' '}
                {portfolio.developing.length}
              </span>
            </div>

            <button
              type="button"
              data-testid="book-next-btn"
              disabled={bookPageIndex >= portfolio.developing.length - 1}
              onClick={() => onTurnBookPage(1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#F5EFE2] bg-[#16131B] border border-white/12 hover:border-[#E6B85C]/60 disabled:opacity-35 rounded cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4 text-[#E6B85C]" />
            </button>

            {activeBook && (
              <button
                type="button"
                data-testid="book-inspect-btn"
                onClick={() => setCodexInspectorOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#E6B85C] bg-[#1A1510] border border-[#E6B85C]/45 hover:border-[#E6B85C] rounded cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Read &amp; View Media</span>
              </button>
            )}
          </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* CHAMBER 3: VIDEO EDITING MEDIEVAL BEDCHAMBER & MAGIC MIRROR PLAYER   */}
      {/* ==================================================================== */}
      {activeChamber === 'mirror' && (
        <>
          {/* Live Interactive Magic Mirror Cinema Viewport locked directly into the 3D gilded mirror glass! */}
          {mirrorBounds.visible && activeVideo && (
            <div
              data-testid="magic-mirror-player"
              style={{
                left: `${mirrorBounds.left}px`,
                top: `${mirrorBounds.top}px`,
                width: `${mirrorBounds.width}px`,
                height: `${mirrorBounds.height}px`,
              }}
              className="pointer-events-auto fixed rounded-sm overflow-hidden border border-[#E6B85C]/55 shadow-[0_0_40px_rgba(136,180,255,0.22)] bg-[#06060b]"
            >
              {parsedVideo.kind === 'native' && parsedVideo.src ? (
                <video
                  key={parsedVideo.src}
                  src={parsedVideo.src}
                  controls
                  autoPlay={mirrorPlaying}
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : parsedVideo.kind === 'embed' && parsedVideo.src ? (
                <iframe
                  key={parsedVideo.src}
                  src={parsedVideo.src}
                  title={activeVideo.title}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0 bg-black"
                />
              ) : (
                <ProceduralMirrorReelPlayer
                  video={activeVideo}
                  playing={mirrorPlaying}
                  onTogglePlay={() => setMirrorPlaying((p) => !p)}
                />
              )}
            </div>
          )}

          {/* Clean Bottom Video Description & Reel Selector Strip */}
          {activeVideo && (
            <div
              data-testid="mirror-reel-panel"
              className="pointer-events-auto fixed bottom-5 left-1/2 -translate-x-1/2 w-[min(860px,94vw)] bg-[#0A0A10]/94 border border-[#E6B85C]/30 rounded-lg px-5 py-3.5 shadow-[0_20px_54px_rgba(0,0,0,0.88)]"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#E6B85C]">
                    <Film className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>
                      {activeVideo.client} · {activeVideo.role} · {activeVideo.duration}
                    </span>
                  </div>
                  <h2 className="font-display text-lg md:text-xl font-medium text-[#F5F1E8] mt-0.5">
                    {activeVideo.title}
                  </h2>
                  <p className="text-xs text-[#C8C2B8] leading-relaxed mt-0.5">
                    {activeVideo.description}
                  </p>
                </div>

                {/* Reel switcher buttons */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {portfolio.video.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setActiveVideoIndex(idx);
                        setMirrorPlaying(true);
                      }}
                      className={`px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        idx === activeVideoIndex
                          ? 'bg-[#1D1812] border-[#E6B85C] text-[#F9E3B0]'
                          : 'bg-[#12121A] border-white/12 text-[#A8A196] hover:text-[#F5F1E8]'
                      }`}
                    >
                      0{idx + 1} · {v.title.length > 16 ? `${v.title.slice(0, 15)}…` : v.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
