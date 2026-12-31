import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { SanctuaryScene, type SanctuaryStateSnapshot } from './scene/SanctuaryScene';
import { AmbientGramophoneAudio } from './audio/ambientGramophoneAudio';
import type { PortfolioWindowId } from './scene/windowFocus';
import type {
  DevelopingWorkItem,
  DisciplineRoomId,
  GraphicWorkItem,
  PortfolioData,
  VideoWorkItem,
} from './data/portfolioTypes';
import {
  loadPortfolioData,
  resolveMediaUrl,
  savePortfolioData,
} from './data/portfolioStore';
import {
  addDevelopingItem,
  addGraphicItem,
  addVideoItem,
  removeDevelopingItem,
  removeGraphicItem,
  removeVideoItem,
} from './data/portfolioValidation';
import type { MirrorScreenBounds } from './scene/undergroundChambers';
import {
  getNextLanguage,
  LANGUAGE_META,
  TRANSLATIONS,
  type LanguageCode,
} from './i18n/languages';
import { TopBar } from './components/TopBar';
import { WindowFocusBar } from './components/WindowFocusBar';
import { Portfolio2DView } from './components/portfolio2d/Portfolio2DView';
import { PortfolioManagerModal } from './components/PortfolioManagerModal';
import {
  resolveWindowTo2DTarget,
  type PortfolioCategoryFilter,
} from './data/inquiryStore';

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SanctuaryScene | null>(null);
  const audioRef = useRef<AmbientGramophoneAudio | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const gramToastTimerRef = useRef<number | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioData>(() => loadPortfolioData());
  const portfolioInitRef = useRef<PortfolioData>(portfolio);
  const [resolvedMedia, setResolvedMedia] = useState<Record<string, string>>({});

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [bannerHovered, setBannerHovered] = useState<boolean>(false);
  const [bannerToastActive, setBannerToastActive] = useState<boolean>(false);
  const [gramophonePlaying, setGramophonePlaying] = useState<boolean>(true);
  const gramophonePlayingRef = useRef<boolean>(true);
  const [gramophoneHovered, setGramophoneHovered] = useState<boolean>(false);
  const [gramophoneToastActive, setGramophoneToastActive] = useState<boolean>(false);
  const [introTipDismissed, setIntroTipDismissed] = useState<boolean>(false);
  const [adminMode, setAdminMode] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('admin') === '1'
      : false
  );
  const [focusedWindow, setFocusedWindow] = useState<PortfolioWindowId | null>(null);
  const [hoveredWindow, setHoveredWindow] = useState<PortfolioWindowId | null>(null);
  const [mainWindowHovered, setMainWindowHovered] = useState<boolean>(false);
  const [portfolio2DActive, setPortfolio2DActive] = useState<boolean>(false);
  const [portfolio2DFilter, setPortfolio2DFilter] = useState<PortfolioCategoryFilter>('all');
  const [portfolio2DAnchor, setPortfolio2DAnchor] = useState<string>('portfolio-top');
  const [descentFade, setDescentFade] = useState<number>(0);
  const [managerOpen, setManagerOpen] = useState<boolean>(false);
  const [managerTab, setManagerTab] = useState<DisciplineRoomId>('corridor');
  const [cinemaMode, setCinemaMode] = useState<boolean>(false);

  // Lifecycle for procedural Web Audio ambient gramophone synthesizer + automatic unlock on first gesture
  useEffect(() => {
    const audio = new AmbientGramophoneAudio();
    audioRef.current = audio;

    const unlockOnGesture = () => {
      if (gramophonePlayingRef.current && audioRef.current && !audioRef.current.isPlaying()) {
        audioRef.current.play();
      }
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    const autoFadeTip = window.setTimeout(() => {
      setIntroTipDismissed(true);
    }, 45000);

    return () => {
      window.clearTimeout(autoFadeTip);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Persist portfolio changes & resolve any IndexedDB uploaded images/videos for 3D + HUD
  useEffect(() => {
    savePortfolioData(portfolio);

    let cancelled = false;
    const resolveAll = async () => {
      const nextMap: Record<string, string> = {};
      const gfxMap: Record<string, string> = {};
      const devImgMap: Record<string, string> = {};

      for (const g of portfolio.graphic) {
        if (g.imageUrl) {
          const url = await resolveMediaUrl(g.imageUrl);
          if (url) {
            nextMap[`gfx:${g.id}`] = url;
            gfxMap[g.id] = url;
          }
        }
      }
      for (const d of portfolio.developing) {
        if (d.imageUrl) {
          const url = await resolveMediaUrl(d.imageUrl);
          if (url) {
            nextMap[`dev-img:${d.id}`] = url;
            devImgMap[d.id] = url;
          }
        }
        if (d.videoUrl) {
          const url = await resolveMediaUrl(d.videoUrl);
          if (url) nextMap[`dev-vid:${d.id}`] = url;
        }
      }
      for (const v of portfolio.video) {
        if (v.videoUrl) {
          const url = await resolveMediaUrl(v.videoUrl);
          if (url) nextMap[`vid:${v.id}`] = url;
        }
      }

      if (!cancelled) {
        setResolvedMedia(nextMap);
        sceneRef.current?.updateGraphicPortfolio(portfolio.graphic, gfxMap);
        sceneRef.current?.updateDevelopingPortfolio(portfolio.developing, devImgMap);
      }
    };

    void resolveAll();
    return () => {
      cancelled = true;
    };
  }, [portfolio]);

  const handleTelemetry = useCallback((snap: SanctuaryStateSnapshot) => {
    const el = stageRef.current;
    if (!el) return;
    el.dataset.sunAzimuth = String(snap.azimuthDeg);
    el.dataset.sunElevation = String(snap.elevationDeg);
    el.dataset.cameraYaw = String(snap.cameraYawDeg);
    el.dataset.cameraPitch = String(snap.cameraPitchDeg);
    el.dataset.windAffected = String(snap.windAffectedLeaves);
    el.dataset.bannerWind = String(snap.bannerWindCm);
    el.dataset.bannerCursorAffected = snap.bannerCursorAffected ? 'true' : 'false';
    el.dataset.bannerHovered = snap.bannerHovered ? 'true' : 'false';
    el.dataset.bannerScreenX = String(snap.bannerScreenX);
    el.dataset.bannerScreenY = String(snap.bannerScreenY);
    el.dataset.gramophoneHovered = snap.gramophoneHovered ? 'true' : 'false';
    el.dataset.gramophoneScreenX = String(snap.gramophoneScreenX);
    el.dataset.gramophoneScreenY = String(snap.gramophoneScreenY);
    el.dataset.mainWindowHovered = snap.mainWindowHovered ? 'true' : 'false';
    el.dataset.mainWindowScreenX = String(snap.mainWindowScreenX);
    el.dataset.mainWindowScreenY = String(snap.mainWindowScreenY);
    el.dataset.portfolio2dActive = snap.portfolio2DActive ? 'true' : 'false';
    el.dataset.focusedWindow = snap.focusedWindow;
    el.dataset.hoveredWindow = snap.hoveredWindow;
    el.dataset.stoneRevealPct = String(snap.stoneRevealPct);
    el.dataset.activeChamber = snap.activeChamber;
    el.dataset.winDesignX = String(snap.windowScreenPoints.design.x);
    el.dataset.winDesignY = String(snap.windowScreenPoints.design.y);
    el.dataset.winEngineeringX = String(snap.windowScreenPoints.engineering.x);
    el.dataset.winEngineeringY = String(snap.windowScreenPoints.engineering.y);
    el.dataset.winVideoX = String(snap.windowScreenPoints.video.x);
    el.dataset.winVideoY = String(snap.windowScreenPoints.video.y);
    el.dataset.winContactX = String(snap.windowScreenPoints.contact.x);
    el.dataset.winContactY = String(snap.windowScreenPoints.contact.y);
    el.dataset.rendererMode = snap.isSoftwareGl ? 'software' : 'gpu';
  }, []);

  const handleBannerClick = useCallback(() => {
    setLanguage((prev) => {
      const next = getNextLanguage(prev);
      sceneRef.current?.setLanguage(next);
      return next;
    });
    setBannerToastActive(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setBannerToastActive(false);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const handleBannerHoverChange = useCallback((hovered: boolean) => {
    setBannerHovered(hovered);
  }, []);

  const handleGramophoneClick = useCallback(() => {
    const next = !gramophonePlayingRef.current;
    gramophonePlayingRef.current = next;
    setGramophonePlaying(next);
    sceneRef.current?.setGramophonePlaying(next);
    if (next) {
      audioRef.current?.play();
    } else {
      audioRef.current?.mute();
    }

    setGramophoneToastActive(true);
    if (gramToastTimerRef.current !== null) {
      window.clearTimeout(gramToastTimerRef.current);
    }
    gramToastTimerRef.current = window.setTimeout(() => {
      setGramophoneToastActive(false);
      gramToastTimerRef.current = null;
    }, 2500);
  }, []);

  const handleGramophoneHoverChange = useCallback((hovered: boolean) => {
    setGramophoneHovered(hovered);
  }, []);

  const handleMainWindowHoverChange = useCallback((hovered: boolean) => {
    setMainWindowHovered(hovered);
  }, []);

  const handleEnterPortfolio2D = useCallback((source: PortfolioWindowId | 'main') => {
    const resolved = resolveWindowTo2DTarget(source);
    setCinemaMode(false);
    setMainWindowHovered(false);
    setHoveredWindow(null);
    setPortfolio2DFilter(resolved.filter);
    setPortfolio2DAnchor(resolved.scrollAnchor);
    setPortfolio2DActive(true);
  }, []);

  const handleExitPortfolio2D = useCallback(() => {
    setPortfolio2DActive(false);
  }, []);

  const handleWindowFocusChange = useCallback((winId: PortfolioWindowId | null) => {
    setFocusedWindow(winId);
  }, []);

  const handleWindowHoverChange = useCallback((winId: PortfolioWindowId | null) => {
    setHoveredWindow(winId);
  }, []);

  const handleDescentFadeChange = useCallback((opacity: number) => {
    setDescentFade(opacity);
  }, []);

  // Mount Three.js WebGL sanctuary ONCE so UI interactions never recreate the WebGLRenderer
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const sanctuary = new SanctuaryScene({
      container,
      initialMotif: 'hybrid',
      initialPreset: 'sanctuary',
      initialDispersion: 1.15,
      initialIntensity: 1.32,
      initialSolarDrift: false,
      initialLanguage: 'en',
      initialPortfolio: portfolioInitRef.current,
      initialGramophonePlaying: gramophonePlayingRef.current,
      onTelemetry: handleTelemetry,
      onBannerClick: handleBannerClick,
      onBannerHoverChange: handleBannerHoverChange,
      onGramophoneClick: handleGramophoneClick,
      onGramophoneHoverChange: handleGramophoneHoverChange,
      onMainWindowHoverChange: handleMainWindowHoverChange,
      onEnterPortfolio2D: handleEnterPortfolio2D,
      onExitPortfolio2D: handleExitPortfolio2D,
      onWindowFocusChange: handleWindowFocusChange,
      onWindowHoverChange: handleWindowHoverChange,
      onDescentFadeChange: handleDescentFadeChange,
    });
    sceneRef.current = sanctuary;

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (gramToastTimerRef.current !== null) {
        window.clearTimeout(gramToastTimerRef.current);
      }
      sanctuary.dispose();
      sceneRef.current = null;
    };
  }, [
    handleTelemetry,
    handleBannerClick,
    handleBannerHoverChange,
    handleGramophoneClick,
    handleGramophoneHoverChange,
    handleMainWindowHoverChange,
    handleEnterPortfolio2D,
    handleExitPortfolio2D,
    handleWindowFocusChange,
    handleWindowHoverChange,
    handleDescentFadeChange,
  ]);

  const handleSelectWindow = useCallback((winId: PortfolioWindowId | null) => {
    setFocusedWindow(winId);
    sceneRef.current?.focusWindow(winId);
  }, []);

  const handleDescendTo2D = useCallback((source: PortfolioWindowId | 'main') => {
    setCinemaMode(false);
    sceneRef.current?.descendToPortfolio2D(source);
  }, []);

  const handleAscendToSanctuary = useCallback(() => {
    setManagerOpen(false);
    sceneRef.current?.ascendFromPortfolio2D();
  }, []);

  // Live mouse/touch tracking -> smoothly steers external sun direction & wind force-field
  useEffect(() => {
    const updateFromClientCoords = (clientX: number, clientY: number) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const nx = (clientX / w) * 2 - 1;
      const ny = -((clientY / h) * 2 - 1);
      sceneRef.current?.setPointerNormalized(nx, ny);
    };

    const onPointerMove = (e: PointerEvent) => {
      updateFromClientCoords(e.clientX, e.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // Keyboard navigation across Sanctuary & Underground Chambers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Hidden owner-only shortcut (Ctrl+Shift+A / Cmd+Shift+A) to reveal portfolio manager later
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminMode((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (managerOpen) {
          setManagerOpen(false);
          return;
        }
        if (portfolio2DActive) {
          handleAscendToSanctuary();
          return;
        }
        setCinemaMode(false);
        handleSelectWindow(null);
        return;
      }

      if (!portfolio2DActive) {
        if (e.key === '0') {
          setCinemaMode(false);
          handleSelectWindow(null);
        } else if (e.key === '1') {
          handleSelectWindow('design');
        } else if (e.key === '2') {
          handleSelectWindow('engineering');
        } else if (e.key === '3') {
          handleSelectWindow('video');
        } else if (e.key === '4') {
          handleSelectWindow('contact');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portfolio2DActive, managerOpen, handleAscendToSanctuary, handleSelectWindow]);

  const handleAddGraphic = useCallback((item: GraphicWorkItem) => {
    setPortfolio((prev) => addGraphicItem(prev, item));
  }, []);
  const handleRemoveGraphic = useCallback((id: string) => {
    setPortfolio((prev) => removeGraphicItem(prev, id));
  }, []);
  const handleAddDeveloping = useCallback((item: DevelopingWorkItem) => {
    setPortfolio((prev) => addDevelopingItem(prev, item));
  }, []);
  const handleRemoveDeveloping = useCallback((id: string) => {
    setPortfolio((prev) => removeDevelopingItem(prev, id));
  }, []);
  const handleAddVideo = useCallback((item: VideoWorkItem) => {
    setPortfolio((prev) => addVideoItem(prev, item));
  }, []);
  const handleRemoveVideo = useCallback((id: string) => {
    setPortfolio((prev) => removeVideoItem(prev, id));
  }, []);

  const t = TRANSLATIONS[language];
  const langMeta = LANGUAGE_META[language];
  const showBannerCaption =
    !portfolio2DActive && !cinemaMode && (bannerHovered || bannerToastActive);
  const showGramophoneCaption =
    !portfolio2DActive && !cinemaMode && (gramophoneHovered || gramophoneToastActive);
  const showIntroTip =
    !portfolio2DActive &&
    focusedWindow === null &&
    hoveredWindow === null &&
    !mainWindowHovered &&
    !cinemaMode &&
    !introTipDismissed;

  return (
    <div
      ref={stageRef}
      data-testid="sanctuary-stage"
      data-language={language}
      data-focused-window={focusedWindow ?? 'none'}
      data-portfolio-2d={portfolio2DActive ? 'true' : 'false'}
      data-gramophone-playing={gramophonePlaying ? 'true' : 'false'}
      data-corridor-count={String(portfolio.graphic.length)}
      data-book-count={String(portfolio.developing.length)}
      data-video-count={String(portfolio.video.length)}
      data-cinema-mode={cinemaMode ? 'true' : 'false'}
      className="relative h-screen w-screen overflow-hidden bg-[#030305] select-none"
    >
      {/* Isolated WebGL 3D Sanctuary Viewport */}
      <div
        ref={canvasMountRef}
        data-testid="sanctuary-canvas"
        aria-label="Interactive 3D medieval stained glass sanctuary"
        className="absolute inset-0 h-full w-full"
      />

      {/* Smooth Dark Stone Floor Threshold Veil during Vertical Descent / Ascent */}
      {descentFade > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-[#040407]"
          style={{ opacity: descentFade }}
        />
      )}

      {/* Upper Cathedral Header (Hidden when inside 2D Editorial Portfolio) */}
      {!portfolio2DActive && (
        <TopBar
          focusedWindow={focusedWindow}
          cinemaMode={cinemaMode}
          t={t}
          dir={langMeta.dir}
          onSelectWindow={handleSelectWindow}
          onToggleCinemaMode={() => setCinemaMode(true)}
        />
      )}

      {/* Subtle Banner Language Caption */}
      {showBannerCaption && (
        <div
          dir={langMeta.dir}
          aria-live="polite"
          className="pointer-events-none fixed top-20 right-6 md:right-10 z-20 px-3.5 py-2 bg-[#0A0A0F]/92 border border-[#E6B85C]/35 rounded-md shadow-[0_12px_32px_rgba(0,0,0,0.75)] transition-opacity duration-200"
        >
          <div className="flex items-center gap-2 text-xs text-[#F5F1E8]">
            <span className="font-medium text-[#E6B85C]">{langMeta.nativeName}</span>
            <span className="text-white/25">·</span>
            <span className="text-[#C8C2B8]">{langMeta.countryLabel}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#9E988E]">{t.bannerHint}</p>
        </div>
      )}

      {/* Subtle Antique Gramophone Hover / Mute-Toggle Caption */}
      {showGramophoneCaption && (
        <div
          dir={langMeta.dir}
          data-testid="gramophone-caption"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 right-6 md:right-10 z-20 px-3.5 py-2 bg-[#0A0A0F]/92 border border-[#E6B85C]/35 rounded-md shadow-[0_12px_32px_rgba(0,0,0,0.78)] transition-opacity duration-200"
        >
          <div className="flex items-center gap-2 text-xs text-[#F5F1E8]">
            {gramophonePlaying ? (
              <Volume2 className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden={true} />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#9E988E]" aria-hidden={true} />
            )}
            <span className="font-medium text-[#E6B85C]">{t.gramophoneTitle}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#9E988E]">
            {gramophonePlaying ? t.gramophonePlaying : t.gramophoneMuted}
          </p>
        </div>
      )}

      {/* Subtle Dimmer Initial Onboarding Tip (Central Window + Language Banner + Interactive 3D) */}
      {showIntroTip && (
        <div
          dir={langMeta.dir}
          data-testid="sanctuary-intro-tip"
          className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 z-20 max-w-[min(720px,92vw)] px-4 py-2.5 bg-[#08080D]/80 border border-white/10 rounded-md shadow-[0_14px_36px_rgba(0,0,0,0.68)] flex items-center gap-3 transition-opacity duration-300"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#C9AE74]/85">
              {t.introTipHeadline}
            </p>
            <p className="text-xs text-[#9C968C] leading-snug mt-0.5">
              {t.introTipBody}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIntroTipDismissed(true)}
            aria-label="Dismiss tip"
            className="p-1 text-[#7D776F] hover:text-[#D2CCC1] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden={true} />
          </button>
        </div>
      )}

      {/* Exit Cinema Mode button */}
      {!portfolio2DActive && cinemaMode && (
        <button
          type="button"
          onClick={() => setCinemaMode(false)}
          dir={langMeta.dir}
          className="fixed top-5 right-6 z-30 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-[#E8E2D7] bg-[#0B0B10]/90 border border-white/15 hover:border-[#E6B85C]/60 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
        >
          {t.exitCinemaMode}
        </button>
      )}

      {/* Upper Cathedral Focused Window Bar (routes all 4 side windows & central window to 2D Portfolio) */}
      {!portfolio2DActive && (
        <WindowFocusBar
          focusedWindow={focusedWindow}
          hoveredWindow={hoveredWindow}
          mainWindowHovered={mainWindowHovered}
          cinemaMode={cinemaMode}
          t={t}
          dir={langMeta.dir}
          onReturnToHall={() => handleSelectWindow(null)}
          onDescendTo2D={handleDescendTo2D}
        />
      )}

      {/* Complete 2D Editorial Portfolio, Everyday's Toolbox & Direct Project Inquiry View */}
      {portfolio2DActive && (
        <Portfolio2DView
          portfolio={portfolio}
          resolvedMedia={resolvedMedia}
          initialFilter={portfolio2DFilter}
          initialScrollAnchor={portfolio2DAnchor}
          t={t}
          dir={langMeta.dir}
          showAdminControls={adminMode}
          onReturnToSanctuary={handleAscendToSanctuary}
          onOpenManager={(tab) => {
            setManagerTab(tab);
            setManagerOpen(true);
          }}
        />
      )}

      {/* Owner Studio Portfolio Manager Drawer */}
      <PortfolioManagerModal
        open={managerOpen}
        initialTab={managerTab}
        portfolio={portfolio}
        dir={langMeta.dir}
        onClose={() => setManagerOpen(false)}
        onAddGraphic={handleAddGraphic}
        onRemoveGraphic={handleRemoveGraphic}
        onAddDeveloping={handleAddDeveloping}
        onRemoveDeveloping={handleRemoveDeveloping}
        onAddVideo={handleAddVideo}
        onRemoveVideo={handleRemoveVideo}
      />
    </div>
  );
}
