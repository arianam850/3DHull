import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Github, Linkedin, Mail, Send } from 'lucide-react';
import { windowIdToChamber, type PortfolioWindowId } from '../scene/windowFocus';
import type { DisciplineRoomId } from '../data/portfolioTypes';
import type { UiTranslations } from '../i18n/languages';

interface WindowFocusBarProps {
  focusedWindow: PortfolioWindowId | null;
  hoveredWindow: PortfolioWindowId | null;
  mainWindowHovered?: boolean;
  cinemaMode: boolean;
  t: UiTranslations;
  dir: 'ltr' | 'rtl';
  onReturnToHall: () => void;
  onDescendTo2D: (source: PortfolioWindowId | 'main') => void;
}

const CONTACT_CHANNELS: Array<{
  id: 'github' | 'telegram' | 'linkedin' | 'email';
  href: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'github', href: 'https://github.com', Icon: Github },
  { id: 'telegram', href: 'https://t.me', Icon: Send },
  { id: 'linkedin', href: 'https://linkedin.com', Icon: Linkedin },
  { id: 'email', href: 'mailto:hello@nocturne.studio', Icon: Mail },
];

export const WindowFocusBar: React.FC<WindowFocusBarProps> = ({
  focusedWindow,
  hoveredWindow,
  mainWindowHovered = false,
  cinemaMode,
  t,
  dir,
  onReturnToHall,
  onDescendTo2D,
}) => {
  if (cinemaMode) return null;

  // Hovering the monumental Central Main Gothic Window reveals a quiet full-portfolio entry caption
  if (!focusedWindow && !hoveredWindow && mainWindowHovered) {
    return (
      <div
        dir={dir}
        data-testid="main-window-hover-caption"
        aria-live="polite"
        className="pointer-events-none fixed bottom-7 left-1/2 -translate-x-1/2 z-20 w-[min(500px,90vw)] px-5 py-3.5 bg-[#09090E]/94 border border-[#E6B85C]/35 rounded-md shadow-[0_18px_48px_rgba(0,0,0,0.82)] transition-opacity duration-150"
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-display text-lg font-medium tracking-[0.03em] text-[#F5F1E8]">
            {t.mainWindowTitle}
          </span>
          <span className="text-[11px] text-[#E6B85C] whitespace-nowrap shrink-0">
            {t.mainWindowClickHint}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#BEB8AE]">
          {t.mainWindowDesc}
        </p>
      </div>
    );
  }

  // Hovering one of the 4 side stained-glass windows directly in the hall
  if (!focusedWindow && hoveredWindow) {
    const winCopy = t.windows[hoveredWindow];
    return (
      <div
        dir={dir}
        data-testid="window-hover-caption"
        aria-live="polite"
        className="pointer-events-none fixed bottom-7 left-1/2 -translate-x-1/2 z-20 w-[min(480px,90vw)] px-5 py-3.5 bg-[#09090E]/94 border border-[#E6B85C]/30 rounded-md shadow-[0_18px_48px_rgba(0,0,0,0.82)] transition-opacity duration-150"
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-display text-lg font-medium tracking-[0.03em] text-[#F5F1E8]">
            {winCopy.navLabel}
          </span>
          <span className="text-[11px] text-[#E6B85C] whitespace-nowrap shrink-0">
            {t.clickWindowHint}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#BEB8AE]">
          {winCopy.hoverDesc}
        </p>
      </div>
    );
  }

  if (!focusedWindow) return null;

  const winCopy = t.windows[focusedWindow];
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const enterLabel =
    winCopy.clickToEnterHint ?? t.mainWindowClickHint;

  return (
    <div
      dir={dir}
      data-testid="window-focus-bar"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 w-[min(680px,92vw)] pointer-events-none"
    >
      {/* Subtle click-to-descend hint -> smoothly plunges camera down into the matching 2D Portfolio Gallery / Form */}
      <button
        type="button"
        data-testid="window-enter-hint"
        onClick={() => onDescendTo2D(focusedWindow)}
        className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 text-[11px] tracking-[0.04em] text-[#D8D0C3]/85 hover:text-[#F5E3BC] bg-[#08080D]/72 hover:bg-[#111119]/92 border border-white/10 hover:border-[#E6B85C]/50 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
      >
        <ArrowDown className="w-3 h-3 text-[#E6B85C]/80" aria-hidden={true} />
        <span>{enterLabel}</span>
      </button>

      {/* Connections Window (#4): Direct GitHub / Telegram / LinkedIn / Email channels */}
      {focusedWindow === 'contact' && (
        <div
          role="group"
          aria-label={winCopy.navLabel}
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5"
        >
          {CONTACT_CHANNELS.map(({ id, href, Icon }) => (
            <a
              key={id}
              href={href}
              target={id === 'email' ? undefined : '_blank'}
              rel={id === 'email' ? undefined : 'noreferrer'}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-[0.03em] text-[#F5F1E8] bg-[#0B0B11]/94 border border-white/14 hover:border-[#E6B85C]/70 hover:text-[#F9E3B0] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
            >
              <Icon className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden={true} />
              <span>{t.channels[id]}</span>
            </a>
          ))}
        </div>
      )}

      {/* Minimal architectural subtitle + smooth return to full sanctuary hall */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 py-2.5 bg-[#09090E]/92 border border-white/12 rounded-md shadow-[0_18px_48px_rgba(0,0,0,0.8)]">
        <p className="text-xs tracking-[0.02em] text-[#C8C2B8] text-center">
          {winCopy.focusSubtitle}
        </p>
        <span aria-hidden="true" className="hidden sm:inline text-white/20">
          ·
        </span>
        <button
          type="button"
          onClick={onReturnToHall}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6B85C] hover:text-[#F9E3B0] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C] rounded-sm"
        >
          <BackIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.returnToHall}</span>
        </button>
      </div>
    </div>
  );
};
