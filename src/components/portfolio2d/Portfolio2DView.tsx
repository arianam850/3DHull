import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  Film,
  Plus,
  X,
} from 'lucide-react';
import serviceBrandImg from '../../assets/images/service_brand_identity_1798711913168.jpg';
import serviceDevImg from '../../assets/images/service_web_game_dev_1798711905581.jpg';
import serviceVideoImg from '../../assets/images/service_video_motion_1798711916280.jpg';
import workWebImg from '../../assets/images/work_featured_web_1798711909894.jpg';
import workBrandImg from '../../assets/images/work_brand_packaging_1798711907280.jpg';
import workCinemaImg from '../../assets/images/work_cinema_3d_1798711906865.jpg';
import type {
  DisciplineRoomId,
  GraphicWorkItem,
  PortfolioData,
} from '../../data/portfolioTypes';
import { parseVideoSource } from '../../data/portfolioValidation';
import type {
  PortfolioCategoryFilter,
  ProjectInquiry,
} from '../../data/inquiryStore';
import type { UiTranslations } from '../../i18n/languages';
import { renderGraphicArtworkCanvas } from '../../scene/undergroundChambers';
import { ToolboxStrip } from './ToolboxStrip';
import { ProjectRequestForm } from './ProjectRequestForm';

interface UnifiedWorkCard {
  uid: string;
  discipline: 'graphic' | 'developing' | 'video';
  disciplineLabel: string;
  title: string;
  subtitle: string;
  year: string;
  description: string;
  metaLine: string;
  imageSrc?: string;
  videoSrc?: string;
  liveUrl?: string;
  repoUrl?: string;
  accentColor: string;
  graphicRef?: GraphicWorkItem;
  featured: boolean;
}

const ProceduralPlatePreview: React.FC<{
  item: GraphicWorkItem;
  alt: string;
  className?: string;
}> = ({ item, alt, className = '' }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const c = renderGraphicArtworkCanvas(item, null);
    setDataUrl(c.toDataURL('image/png'));
  }, [item]);

  if (!dataUrl) {
    return (
      <div
        className={`w-full h-full bg-[#111116] flex items-center justify-center text-xs text-[#8E8980] ${className}`}
      >
        {item.title}
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`w-full h-full object-cover ${className}`}
    />
  );
};

interface Portfolio2DViewProps {
  portfolio: PortfolioData;
  resolvedMedia: Record<string, string>;
  initialFilter: PortfolioCategoryFilter;
  initialScrollAnchor: string;
  t: UiTranslations;
  dir: 'ltr' | 'rtl';
  showAdminControls?: boolean;
  onReturnToSanctuary: () => void;
  onOpenManager?: (tab: DisciplineRoomId) => void;
  onInquirySubmitted?: (inquiry: ProjectInquiry) => void;
}

const STUDIO_METRICS = [
  { value: '84+', label: 'Satisfied Clients', detail: 'Across 14 countries · 2021–2026' },
  { value: '140+', label: 'Delivered Projects', detail: 'Brand, Web, 3D & Cinema' },
  { value: '98%', label: 'Client Satisfaction', detail: '5.0 avg review · repeat partners' },
  { value: '< 24h', label: 'Response Time', detail: 'Direct senior studio lead' },
] as const;

const STUDIO_PROCESS = [
  {
    step: '01',
    title: 'Discovery & Brief',
    body: 'We align on audience, deliverables, references, and clear milestones before a single pixel or line of code is produced.',
  },
  {
    step: '02',
    title: 'Visual Direction',
    body: 'Styleframes, interactive wireframes, or lookdev previews establish the exact tone and artistic bar early.',
  },
  {
    step: '03',
    title: 'Craft & Production',
    body: 'Iterative execution across Adobe CC, Blender, Unreal/Unity, or full-stack TypeScript with regular milestone previews.',
  },
  {
    step: '04',
    title: 'Delivery & Handover',
    body: 'Clean source files, production deployment, master exports, and post-launch refinement included.',
  },
] as const;

const CLIENT_TESTIMONIALS = [
  {
    quote:
      'They redesigned our entire brand identity and shipped an interactive web experience that lifted qualified enterprise inquiries by 2.4x within the first quarter.',
    author: 'Marcus Lindholm',
    role: 'Founder & Creative Director',
    company: 'Vespera Architecture Studio',
  },
  {
    quote:
      'Rare combination of visual taste and real engineering rigor. Our launch trailer and 3D product visuals looked cinema-grade and shipped three days ahead of schedule.',
    author: 'Nadia Rostami',
    role: 'Head of Brand',
    company: 'Kinetix Interactive',
  },
  {
    quote:
      'From Unreal cinematics to clean web architecture, communication stayed sharp and effortless. Easily our favorite multidisciplinary partner to commission.',
    author: 'Daniel Park',
    role: 'Executive Producer',
    company: 'Monolith Digital Labs',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'How quickly can we start a new project?',
    a: 'We typically open 2–3 studio slots per month. Most graphic, web, or video commissions kick off within 3 to 5 business days of brief confirmation.',
  },
  {
    q: 'Do you handle combined projects (Brand + Website + Video/3D)?',
    a: 'Yes. Many clients commission a unified package — brand identity, interactive website or game world, and launch edit — so every touchpoint shares one cohesive visual language.',
  },
  {
    q: 'Will I receive full source files and commercial rights?',
    a: 'Always. Upon final milestone completion, full commercial usage rights and organized source files (Figma, Adobe CC, Blender/3D assets, or Git repository) transfer directly to you.',
  },
  {
    q: 'How are revisions and payments structured?',
    a: 'Standard projects run 50% upfront and 50% on final delivery (or 3 milestones for larger builds), with two structured revision rounds built into every phase.',
  },
] as const;

export const Portfolio2DView: React.FC<Portfolio2DViewProps> = ({
  portfolio,
  resolvedMedia,
  initialFilter,
  initialScrollAnchor,
  t,
  dir,
  showAdminControls = false,
  onReturnToSanctuary,
  onOpenManager,
  onInquirySubmitted,
}) => {
  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const [activeFilter, setActiveFilter] = useState<PortfolioCategoryFilter>(initialFilter);
  const [selectedWork, setSelectedWork] = useState<UnifiedWorkCard | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [inquiryPrefill, setInquiryPrefill] = useState<{
    service?: string;
    summary?: string;
  }>({});

  // Sync filter & smooth scroll target whenever user descends from a specific 3D stained-glass window
  useEffect(() => {
    setActiveFilter(initialFilter);
    const timer = window.setTimeout(() => {
      if (initialScrollAnchor === 'portfolio-top') {
        scrollRootRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(initialScrollAnchor);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [initialFilter, initialScrollAnchor]);

  // Close lightbox cleanly on Escape without ascending prematurely
  useEffect(() => {
    if (!selectedWork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setSelectedWork(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [selectedWork]);

  // Merge all real portfolio items across Graphic Design, Developing, and Video Editing with curated flagship photography
  const allWorks = useMemo<UnifiedWorkCard[]>(() => {
    const devCards: UnifiedWorkCard[] = portfolio.developing.map((d, idx) => {
      const uploaded =
        resolvedMedia[`dev-img:${d.id}`] ||
        (d.imageUrl && !d.imageUrl.startsWith('idb:') ? d.imageUrl : undefined);
      const uploadedVid =
        resolvedMedia[`dev-vid:${d.id}`] ||
        (d.videoUrl && !d.videoUrl.startsWith('idb:') ? d.videoUrl : undefined);
      return {
        uid: `dev:${d.id}`,
        discipline: 'developing',
        disciplineLabel: t.windows.engineering.navLabel,
        title: d.title,
        subtitle: d.role,
        year: d.year,
        description: d.description,
        metaLine: d.stack.join(' · '),
        imageSrc: uploaded || (idx === 0 ? workWebImg : undefined),
        videoSrc: uploadedVid,
        liveUrl: d.liveUrl,
        repoUrl: d.repoUrl,
        accentColor: '#60A5FA',
        featured: idx === 0,
      };
    });

    const graphicCards: UnifiedWorkCard[] = portfolio.graphic.map((g, idx) => {
      const uploaded =
        resolvedMedia[`gfx:${g.id}`] ||
        (g.imageUrl && !g.imageUrl.startsWith('idb:') ? g.imageUrl : undefined);
      return {
        uid: `gfx:${g.id}`,
        discipline: 'graphic',
        disciplineLabel: t.windows.design.navLabel,
        title: g.title,
        subtitle: g.subtitle || g.category,
        year: g.year,
        description: g.description,
        metaLine: `${g.category} · ${g.year}`,
        imageSrc: uploaded || (idx === 0 ? workBrandImg : undefined),
        accentColor: g.accentColor || '#E6B85C',
        graphicRef: g,
        featured: idx === 0,
      };
    });

    const videoCards: UnifiedWorkCard[] = portfolio.video.map((v, idx) => {
      const uploadedVid =
        resolvedMedia[`vid:${v.id}`] ||
        (v.videoUrl && !v.videoUrl.startsWith('idb:') ? v.videoUrl : undefined);
      return {
        uid: `vid:${v.id}`,
        discipline: 'video',
        disciplineLabel: t.windows.video.navLabel,
        title: v.title,
        subtitle: `${v.client} · ${v.role}`,
        year: v.year,
        description: v.description,
        metaLine: `${v.client} · ${v.duration} · ${v.year}`,
        imageSrc: v.posterUrl || (idx === 0 ? workCinemaImg : undefined),
        videoSrc: uploadedVid,
        accentColor: v.accentColor || '#E6B85C',
        featured: idx === 0,
      };
    });

    // Interleave flagship hero cards first so "All Works" opens with an asymmetric agency showcase
    const combined: UnifiedWorkCard[] = [];
    const maxLen = Math.max(devCards.length, graphicCards.length, videoCards.length);
    for (let i = 0; i < maxLen; i++) {
      if (devCards[i]) combined.push(devCards[i]);
      if (graphicCards[i]) combined.push(graphicCards[i]);
      if (videoCards[i]) combined.push(videoCards[i]);
    }
    return combined;
  }, [portfolio, resolvedMedia, t]);

  const filteredWorks = useMemo(
    () =>
      activeFilter === 'all'
        ? allWorks
        : allWorks.filter((w) => w.discipline === activeFilter),
    [allWorks, activeFilter]
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRequestSimilar = (work: UnifiedWorkCard) => {
    const mappedService =
      work.discipline === 'graphic'
        ? 'Graphic & Brand Identity'
        : work.discipline === 'developing'
          ? 'Web & Interactive Developing'
          : 'Video Editing & Motion';
    setInquiryPrefill({
      service: mappedService,
      summary: `Project inspired by "${work.title}"`,
    });
    setSelectedWork(null);
    window.setTimeout(() => scrollToSection('portfolio-inquiry'), 60);
  };

  const selectedParsedVideo = selectedWork?.videoSrc
    ? parseVideoSource(selectedWork.videoSrc)
    : { kind: 'procedural' as const };

  return (
    <div
      ref={scrollRootRef}
      dir={dir}
      data-testid="portfolio-2d-view"
      className="fixed inset-0 z-25 overflow-y-auto bg-[#050507] text-[#F5F1E8] scroll-smooth"
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#050507]/95 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('portfolio-top')}
            className="font-display text-2xl font-medium tracking-[0.06em] text-[#F5F1E8] hover:text-[#E6B85C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Nocturne
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Portfolio sections"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#A8A196]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('portfolio-capabilities')}
              className="hover:text-[#F5F1E8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.portfolio2d.navCapabilities}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio-gallery')}
              className="hover:text-[#F5F1E8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.portfolio2d.navWorks}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio-process')}
              className="hover:text-[#F5F1E8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.portfolio2d.navProcess}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio-inquiry')}
              className="hover:text-[#F5F1E8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.portfolio2d.navRequest}
            </button>
          </nav>

          {/* Zone 3: Single primary action — smoothly ascend back up into the 3D Sanctuary */}
          <div className="flex items-center gap-2.5 shrink-0">
            {showAdminControls && onOpenManager && (
              <button
                type="button"
                data-testid="open-portfolio-manager-btn"
                onClick={() => onOpenManager('corridor')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F5E3BC] bg-[#16131C] border border-[#E6B85C]/45 hover:border-[#E6B85C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                <span>{t.managePortfolio}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="return-3d-sanctuary-btn"
              onClick={onReturnToSanctuary}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F5F1E8] bg-[#101016] border border-white/16 hover:border-[#E6B85C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
              <span>{t.portfolio2d.backTo3D}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="portfolio-top" className="max-w-7xl mx-auto px-6 md:px-10">
        {/* ================================================================ */}
        {/* 1. EDITORIAL HERO + QUANTITATIVE CLIENT SATISFACTION PROOF STRIP */}
        {/* ================================================================ */}
        <section className="pt-14 pb-16 md:pt-20 md:pb-20">
          <div className="max-w-4xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#E6B85C]">
              {t.portfolio2d.heroKicker}
            </p>
            <h1
              className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#F5F1E8] leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              {t.portfolio2d.heroHeadline}
            </h1>
            <p className="mt-5 text-base md:text-lg text-[#A8A196] leading-relaxed max-w-2xl">
              {t.portfolio2d.heroLead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => scrollToSection('portfolio-inquiry')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#09090D] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.portfolio2d.ctaStartProject}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('portfolio-gallery')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#F5F1E8] bg-[#0D0D12] border border-white/14 hover:border-white/30 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.portfolio2d.ctaViewWorks}</span>
              </button>
            </div>
          </div>

          {/* Full-width 4-column quantitative proof & satisfied clients strip */}
          <div
            data-testid="studio-metrics-strip"
            className="mt-14 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {STUDIO_METRICS.map((metric) => (
              <div key={metric.label}>
                <div className="text-3xl md:text-4xl font-semibold font-mono tabular-nums tracking-tight text-[#F5F1E8]">
                  {metric.value}
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#D8D2C6]">
                  {metric.label}
                </div>
                <div className="mt-0.5 text-xs text-[#8E8980]">{metric.detail}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. CAPABILITIES 3-CARD DARK STUDIO SHOWCASE (Ref 2 Aesthetic)    */}
        {/* ================================================================ */}
        <section id="portfolio-capabilities" className="pb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#F5F1E8]">
                {t.portfolio2d.capabilitiesTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#9A948A]">
                {t.portfolio2d.capabilitiesSub}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                id: 'graphic' as const,
                title: t.windows.design.navLabel,
                desc: 'Brand systems, luxury packaging, editorial layouts & custom visual worlds.',
                img: serviceBrandImg,
                alt: 'Matte black and brushed gold architectural compass studio visual for Brand Identity',
              },
              {
                id: 'developing' as const,
                title: t.windows.engineering.navLabel,
                desc: 'Interactive React & WebGL apps, 3D scenes, Unity, Unreal & Roblox Studio builds.',
                img: serviceDevImg,
                alt: 'Precision articulated black robotic hand and core studio render for Web and Game Development',
              },
              {
                id: 'video' as const,
                title: t.windows.video.navLabel,
                desc: 'Cinematic trailers, color grading, VFX compositing & bespoke FL Studio sound design.',
                img: serviceVideoImg,
                alt: 'Anamorphic matte black and gold cinema lens studio visual for Video Editing and Motion',
              },
            ].map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setActiveFilter(card.id);
                  scrollToSection('portfolio-gallery');
                }}
                className="group text-left rounded-2xl bg-[#050506] border border-white/10 hover:border-[#E6B85C]/50 overflow-hidden transition-colors cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
              >
                <div className="aspect-square w-full bg-[#050505] overflow-hidden flex items-center justify-center p-6">
                  <img
                    src={card.img}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="px-6 pb-6 pt-2 flex items-end justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight text-[#F5F1E8] group-hover:text-[#E6B85C] transition-colors">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#8E8980] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#8E8980] group-hover:text-[#E6B85C] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. EVERYDAY'S TOOLBOX (Ref 3 Aesthetic — All Adobe + 3D/Engines) */}
        {/* ================================================================ */}
        <div className="pb-20">
          <ToolboxStrip
            title={t.portfolio2d.toolboxTitle}
            subtitle={t.portfolio2d.toolboxSubtitle}
          />
        </div>

        {/* ================================================================ */}
        {/* 4. SELECTED WORKS ASYMMETRIC BENTO GALLERY (Ref 1 Aesthetic)     */}
        {/* ================================================================ */}
        <section
          id="portfolio-gallery"
          data-testid="portfolio-gallery-section"
          className="pt-16 pb-20 border-t border-white/10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#F5F1E8]">
                {t.portfolio2d.galleryTitle}
              </h2>
              <p className="mt-2 text-sm text-[#9A948A] max-w-xl">
                {t.portfolio2d.gallerySubtitle}
              </p>
            </div>

            {/* Interactive Category Filter Segmented Control */}
            <div
              role="tablist"
              aria-label="Filter portfolio works"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0C0C11] border border-white/10 rounded-xl self-start md:self-auto"
            >
              {(
                [
                  { id: 'all', label: t.portfolio2d.filterAll },
                  { id: 'graphic', label: t.windows.design.navLabel },
                  { id: 'developing', label: t.windows.engineering.navLabel },
                  { id: 'video', label: t.windows.video.navLabel },
                ] as const
              ).map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`gallery-filter-${tab.id}`}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#E6B85C] text-[#09090D]'
                        : 'text-[#A8A196] hover:text-[#F5F1E8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Asymmetric 12-column editorial bento grid inspired by Reference 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {filteredWorks.map((work, idx) => {
              // Guarantee every 2-card row sums cleanly to 12 columns ([7,5] then [5,7]),
              // and give any unpaired trailing card a full-width 12-column cinematic banner.
              const isTrailingSolo =
                idx === filteredWorks.length - 1 && filteredWorks.length % 2 === 1;
              const rowIndex = Math.floor(idx / 2);
              const isFirstInRow = idx % 2 === 0;
              const isWideSlot = rowIndex % 2 === 0 ? isFirstInRow : !isFirstInRow;
              const colClass = isTrailingSolo
                ? 'lg:col-span-12'
                : isWideSlot
                  ? 'lg:col-span-7'
                  : 'lg:col-span-5';
              const aspectClass = isTrailingSolo
                ? 'aspect-[21/9]'
                : isWideSlot
                  ? 'aspect-[4/3]'
                  : 'aspect-[16/10]';

              return (
                <article
                  key={work.uid}
                  data-testid="gallery-work-card"
                  onClick={() => setSelectedWork(work)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedWork(work);
                    }
                  }}
                  className={`${colClass} group rounded-2xl bg-[#0D0D12] border border-white/8 hover:border-white/24 overflow-hidden transition-colors cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]`}
                >
                  <div className={`relative w-full flex-1 min-h-[260px] ${aspectClass} bg-[#13131A] overflow-hidden`}>
                    {work.imageSrc ? (
                      <img
                        src={work.imageSrc}
                        alt={work.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : work.graphicRef ? (
                      <ProceduralPlatePreview
                        item={work.graphicRef}
                        alt={work.title}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      /* Bespoke architectural typographic & visual fallback card (Zero broken images) */
                      <div
                        className="w-full h-full flex flex-col justify-between p-7"
                        style={{
                          background: `radial-gradient(circle at 75% 25%, ${work.accentColor}26 0%, #101017 65%, #09090D 100%)`,
                        }}
                      >
                        <div className="flex items-center justify-between text-xs font-mono text-[#A8A196]">
                          <span>{work.disciplineLabel}</span>
                          <span className="tabular-nums">{work.year}</span>
                        </div>
                        <div>
                          <div className="font-display text-3xl md:text-4xl font-medium text-[#F5F1E8] tracking-tight">
                            {work.title}
                          </div>
                          <p className="mt-2 text-xs text-[#A8A196] line-clamp-2 max-w-md">
                            {work.description}
                          </p>
                        </div>
                        <div className="text-[11px] font-mono text-[#E6B85C]">
                          {work.metaLine}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Clean Reference-1 Style Caption Footer (Zero Pills) */}
                  <div className="px-6 py-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold tracking-tight text-[#F5F1E8] group-hover:text-[#E6B85C] transition-colors truncate">
                        {work.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#9A948A] truncate">
                        {work.disciplineLabel} · {work.year}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#8E8980] group-hover:text-[#E6B85C] shrink-0 mt-1 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. STUDIO PROCESS, TESTIMONIALS & FAQ (Trust & Conversion)       */}
        {/* ================================================================ */}
        <section
          id="portfolio-process"
          className="pt-16 pb-20 border-t border-white/10 space-y-20"
        >
          {/* 4-Step Workflow */}
          <div>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#F5F1E8]">
              {t.portfolio2d.processTitle}
            </h2>
            <p className="mt-2 text-sm text-[#9A948A] max-w-xl">
              {t.portfolio2d.processSubtitle}
            </p>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STUDIO_PROCESS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#09090D] border border-white/8 p-6"
                >
                  <span className="font-mono text-xs text-[#E6B85C] tabular-nums">
                    {item.step}.
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-[#F5F1E8]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#9A948A] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Attributable Client Testimonials */}
          <div>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#F5F1E8]">
              {t.portfolio2d.testimonialsTitle}
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {CLIENT_TESTIMONIALS.map((review) => (
                <blockquote
                  key={review.author}
                  className="rounded-2xl bg-[#09090D] border border-white/8 p-6 flex flex-col justify-between gap-6"
                >
                  <p className="text-sm text-[#D8D2C6] leading-relaxed">
                    “{review.quote}”
                  </p>
                  <footer className="pt-4 border-t border-white/8">
                    <div className="text-sm font-semibold text-[#F5F1E8]">
                      {review.author}
                    </div>
                    <div className="text-xs text-[#8E8980] mt-0.5">
                      {review.role} · {review.company}
                    </div>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>

          {/* Concise FAQ Accordion */}
          <div className="max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#F5F1E8]">
              {t.portfolio2d.faqTitle}
            </h2>
            <div className="mt-6 divide-y divide-white/10 border-t border-b border-white/10">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-sm md:text-base font-medium text-[#F5F1E8] group-hover:text-[#E6B85C] transition-colors">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#8E8980] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#E6B85C]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm text-[#9A948A] leading-relaxed max-w-2xl">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. DIRECT PROJECT REQUEST FORM (Ref 4 Aesthetic)                 */}
        {/* ================================================================ */}
        <ProjectRequestForm
          prefillService={inquiryPrefill.service}
          prefillSummary={inquiryPrefill.summary}
          dir={dir}
          copy={t.portfolio2d.form}
          onInquirySubmitted={onInquirySubmitted}
        />

        {/* Quiet Architectural Footer */}
        <footer className="py-10 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E8980]">
          <div className="flex items-center gap-3">
            <span className="font-display text-base text-[#F5F1E8]">Nocturne</span>
            <span aria-hidden="true">·</span>
            <span>Multimodal Creative, 3D &amp; Development Studio</span>
          </div>
          <button
            type="button"
            onClick={onReturnToSanctuary}
            className="inline-flex items-center gap-1.5 text-[#C8C2B8] hover:text-[#E6B85C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.portfolio2d.backTo3D}</span>
          </button>
        </footer>
      </main>

      {/* ================================================================ */}
      {/* FULLSCREEN PROJECT CASE STUDY LIGHTBOX MODAL                     */}
      {/* ================================================================ */}
      {selectedWork && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedWork.title}
          data-testid="work-detail-lightbox"
          onClick={() => setSelectedWork(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0B0B10] border border-white/14 shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/10">
              <div>
                <p className="text-xs font-mono text-[#E6B85C]">
                  {selectedWork.disciplineLabel} · {selectedWork.year}
                </p>
                <h3 className="text-2xl font-semibold text-[#F5F1E8] mt-1">
                  {selectedWork.title}
                </h3>
                <p className="text-xs text-[#9A948A] mt-0.5">{selectedWork.subtitle}</p>
              </div>
              <button
                type="button"
                data-testid="close-lightbox-btn"
                onClick={() => setSelectedWork(null)}
                aria-label="Close project details"
                className="p-2 rounded-lg text-[#9A948A] hover:text-[#F5F1E8] border border-white/10 hover:border-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Media preview or live video playback */}
              {selectedParsedVideo.kind === 'native' && selectedParsedVideo.src ? (
                <video
                  src={selectedParsedVideo.src}
                  controls
                  playsInline
                  className="w-full max-h-[460px] rounded-xl bg-black border border-white/10"
                />
              ) : selectedParsedVideo.kind === 'embed' && selectedParsedVideo.src ? (
                <iframe
                  src={selectedParsedVideo.src}
                  title={selectedWork.title}
                  allowFullScreen
                  className="w-full aspect-video rounded-xl bg-black border border-white/10"
                />
              ) : selectedWork.imageSrc ? (
                <img
                  src={selectedWork.imageSrc}
                  alt={selectedWork.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[460px] object-cover rounded-xl border border-white/10"
                />
              ) : selectedWork.graphicRef ? (
                <div className="w-full h-80 rounded-xl overflow-hidden border border-white/10">
                  <ProceduralPlatePreview item={selectedWork.graphicRef} alt={selectedWork.title} />
                </div>
              ) : (
                <div className="w-full h-64 rounded-xl bg-[#111118] border border-white/10 flex flex-col items-center justify-center gap-2 text-[#9A948A]">
                  <Film className="w-7 h-7 text-[#E6B85C]" aria-hidden="true" />
                  <span className="text-xs font-mono">{selectedWork.metaLine}</span>
                </div>
              )}

              <div className="text-xs font-mono text-[#9A948A]">{selectedWork.metaLine}</div>

              <p className="text-sm md:text-base text-[#D8D2C6] leading-relaxed">
                {selectedWork.description}
              </p>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {selectedWork.liveUrl && (
                    <a
                      href={selectedWork.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F5F1E8] bg-[#14141D] border border-white/14 hover:border-[#E6B85C]/60 rounded-lg"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                      <span>Live Project</span>
                    </a>
                  )}
                  {selectedWork.repoUrl && (
                    <a
                      href={selectedWork.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F5F1E8] bg-[#14141D] border border-white/14 hover:border-[#E6B85C]/60 rounded-lg"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                      <span>Source Code</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="request-similar-btn"
                  onClick={() => handleRequestSimilar(selectedWork)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#09090D] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-lg transition-colors cursor-pointer"
                >
                  <span>Request Similar Project</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
