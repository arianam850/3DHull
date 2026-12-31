import React, { useState } from 'react';
import type { UiTranslations } from '../i18n/languages';
import { PORTFOLIO_WINDOW_ORDER, type PortfolioWindowId } from '../scene/windowFocus';

interface TopBarProps {
  focusedWindow: PortfolioWindowId | null;
  cinemaMode: boolean;
  t: UiTranslations;
  dir: 'ltr' | 'rtl';
  onSelectWindow: (windowId: PortfolioWindowId | null) => void;
  onToggleCinemaMode: () => void;
}

type HoverTargetId = PortfolioWindowId | 'brand' | 'action' | null;

export const TopBar: React.FC<TopBarProps> = ({
  focusedWindow,
  cinemaMode,
  t,
  dir,
  onSelectWindow,
  onToggleCinemaMode,
}) => {
  const [hoveredItem, setHoveredItem] = useState<HoverTargetId>(null);

  return (
    <header
      dir={dir}
      className={`fixed top-0 left-0 right-0 z-20 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        cinemaMode ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
      style={{
        background:
          'linear-gradient(to bottom, rgba(4, 4, 6, 0.88) 0%, rgba(4, 4, 6, 0.42) 70%, rgba(4, 4, 6, 0) 100%)',
      }}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 md:gap-8 px-5 py-4 md:px-10 md:py-5">
        {/* Zone 1: Single-element brand wordmark (clicking returns to full Sanctuary overview) */}
        <div
          className="relative shrink-0"
          onMouseEnter={() => setHoveredItem('brand')}
          onMouseLeave={() => setHoveredItem((prev) => (prev === 'brand' ? null : prev))}
        >
          <a
            href="#sanctuary"
            onClick={(e) => {
              e.preventDefault();
              onSelectWindow(null);
            }}
            onFocus={() => setHoveredItem('brand')}
            onBlur={() => setHoveredItem((prev) => (prev === 'brand' ? null : prev))}
            className="font-display text-2xl md:text-[26px] font-medium tracking-[0.06em] text-[#F5F1E8] hover:text-[#E6B85C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C] rounded-sm"
          >
            Nocturne
          </a>

          {/* Hover description popover for Brand / Sanctuary Overview */}
          <div
            role="tooltip"
            aria-hidden={hoveredItem !== 'brand'}
            className={`pointer-events-none absolute top-full mt-3 ${
              dir === 'rtl' ? 'right-0' : 'left-0'
            } w-60 px-3.5 py-2.5 bg-[#0A0A10]/96 border border-white/12 rounded-md shadow-[0_16px_40px_rgba(0,0,0,0.85)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              hoveredItem === 'brand'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-1.5'
            }`}
          >
            <p className="text-xs leading-relaxed text-[#C8C2B8]">
              {t.sanctuaryHoverDesc}
            </p>
          </div>
        </div>

        {/* Zone 2: 4 Clean single-line options aligned strictly to the 4 stained-glass windows */}
        <nav
          aria-label="Primary navigation"
          className="hidden sm:flex items-center gap-6 md:gap-8 text-sm tracking-[0.02em]"
        >
          {PORTFOLIO_WINDOW_ORDER.map((winId, idx) => {
            const isActive = focusedWindow === winId;
            const isHovered = hoveredItem === winId;
            const copy = t.windows[winId];

            return (
              <div
                key={winId}
                className="relative shrink-0"
                onMouseEnter={() => setHoveredItem(winId)}
                onMouseLeave={() => setHoveredItem((prev) => (prev === winId ? null : prev))}
              >
                <button
                  type="button"
                  onClick={() => onSelectWindow(winId)}
                  onFocus={() => setHoveredItem(winId)}
                  onBlur={() => setHoveredItem((prev) => (prev === winId ? null : prev))}
                  aria-current={isActive ? 'page' : undefined}
                  aria-describedby={`nav-desc-${winId}`}
                  className={`relative py-1.5 font-normal transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C] rounded-sm ${
                    isActive
                      ? 'text-[#F5F1E8]'
                      : 'text-[#A6A095] hover:text-[#F5F1E8]'
                  }`}
                >
                  {copy.navLabel}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[1px] bg-[#E6B85C] transition-opacity duration-200 ${
                      isActive || isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>

                {/* Contextual hover description card for each section option */}
                <div
                  id={`nav-desc-${winId}`}
                  role="tooltip"
                  data-testid={`nav-tooltip-${winId}`}
                  aria-hidden={!isHovered}
                  className={`pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-3 w-64 px-4 py-3 bg-[#0A0A10]/96 border border-[#E6B85C]/30 rounded-md shadow-[0_18px_44px_rgba(0,0,0,0.88)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isHovered
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 -translate-y-1.5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-display text-base font-medium text-[#F5F1E8]">
                      {copy.navLabel}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#E6B85C]">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#BEB8AE]">
                    {copy.hoverDesc}
                  </p>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Single contextual primary action (Return to Hall when focused, Cinema Mode in overview) */}
        <div
          className="relative flex items-center shrink-0"
          onMouseEnter={() => setHoveredItem('action')}
          onMouseLeave={() => setHoveredItem((prev) => (prev === 'action' ? null : prev))}
        >
          <button
            type="button"
            onClick={focusedWindow ? () => onSelectWindow(null) : onToggleCinemaMode}
            onFocus={() => setHoveredItem('action')}
            onBlur={() => setHoveredItem((prev) => (prev === 'action' ? null : prev))}
            className="px-4 py-2 text-xs font-medium tracking-[0.04em] text-[#F5F1E8] bg-[#121218] border border-white/15 hover:border-[#E6B85C]/60 hover:text-[#F9E3B0] transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C]"
          >
            {focusedWindow ? t.returnToHall : t.cinemaMode}
          </button>

          <div
            role="tooltip"
            aria-hidden={hoveredItem !== 'action'}
            className={`pointer-events-none absolute top-full mt-3 ${
              dir === 'rtl' ? 'left-0' : 'right-0'
            } w-60 px-3.5 py-2.5 bg-[#0A0A10]/96 border border-white/12 rounded-md shadow-[0_16px_40px_rgba(0,0,0,0.85)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              hoveredItem === 'action'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-1.5'
            }`}
          >
            <p className="text-xs leading-relaxed text-[#C8C2B8]">
              {focusedWindow ? t.returnHoverDesc : t.cinemaHoverDesc}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
