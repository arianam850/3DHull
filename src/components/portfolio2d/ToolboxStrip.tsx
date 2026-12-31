import React, { useState } from 'react';
import { STUDIO_TOOLBOX_ITEMS, type ToolboxItem } from '../../data/toolboxData';

const ToolBadgeGraphic: React.FC<{ item: ToolboxItem }> = ({ item }) => {
  if (item.kind === 'adobe') {
    return (
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center font-sans font-bold text-[15px] tracking-tight select-none"
        style={{
          backgroundColor: item.bgColor,
          color: item.accentColor,
          border: `1.5px solid ${item.borderColor}`,
        }}
      >
        {item.shortCode}
      </div>
    );
  }

  if (item.kind === 'blender') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <path
          d="M19.5 11.5 L26.5 16.5 M10.5 20.5 L21.5 18.5 M14 27.5 L20.5 22.5"
          stroke="#EA7600"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="22.5" r="7.5" fill="none" stroke="#EA7600" strokeWidth="3.2" />
        <circle cx="24" cy="22.5" r="3.4" fill="#265787" />
      </svg>
    );
  }

  if (item.kind === 'flstudio') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <path
          d="M22 9 C24.5 9 27 10.5 26 13 C23.5 13 21.5 12 20 11 C19.5 10 20.5 9 22 9 Z"
          fill="#65C736"
        />
        <path
          d="M18.5 12.5 C24 12.5 28 16 26.8 22 C25.6 27.8 20.8 31.8 16.5 31 C13.2 30.4 12 26.2 13.6 21.6 C14.9 17.8 15.2 12.5 18.5 12.5 Z"
          fill="#FF7A1A"
        />
        <path
          d="M17.2 17.5 C16.2 21 15.8 25 17.8 27.2"
          stroke="#FFD08A"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }

  if (item.kind === '3dsmax') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <path
          d="M11 10 L27 10 L19.5 19.5 L28 29 L11 30 L17.5 20.5 Z"
          fill="none"
          stroke="#0696D7"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M11 10 L19.5 19.5 L27 10" fill="#0696D7" fillOpacity="0.28" />
        <path d="M19.5 19.5 L28 29 L11 30" fill="#2DD4BF" fillOpacity="0.26" />
      </svg>
    );
  }

  if (item.kind === 'roblox') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <g transform="rotate(14 20 20)">
          <rect
            x="9.5"
            y="9.5"
            width="21"
            height="21"
            rx="2.5"
            fill="none"
            stroke="#00A2FF"
            strokeWidth="5.2"
          />
          <rect x="17.5" y="17.5" width="5" height="5" fill="#0E0E13" />
        </g>
      </svg>
    );
  }

  if (item.kind === 'unreal') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <circle cx="20" cy="20" r="13.5" fill="none" stroke="#EAE6DF" strokeWidth="1.7" />
        <path
          d="M15 13.5 L15 23.2 C15 25.4 16.7 26.8 18.8 26.2 L23.5 23.8 L23.5 13.5 M23.5 23.8 L26.2 26.5"
          fill="none"
          stroke="#F5F1E8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.kind === 'unity') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <polygon
          points="20,8 30.5,14 30.5,26 20,32 9.5,26 9.5,14"
          fill="none"
          stroke="#E8E4DC"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M20 8 L20 20 M20 20 L30.5 26 M20 20 L9.5 26"
          stroke="#E8E4DC"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (item.kind === 'figma') {
    return (
      <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
        <path d="M15.5 9 H20 V16.5 H15.5 A3.75 3.75 0 0 1 15.5 9 Z" fill="#F24E1E" />
        <path d="M20 9 H24.5 A3.75 3.75 0 0 1 24.5 16.5 H20 V9 Z" fill="#FF7262" />
        <circle cx="23.75" cy="20.25" r="3.75" fill="#1ABCFE" />
        <path d="M15.5 16.5 H20 V24 H15.5 A3.75 3.75 0 0 1 15.5 16.5 Z" fill="#A259FF" />
        <path d="M15.5 24 H20 V27.75 A3.75 3.75 0 1 1 15.5 24 Z" fill="#0ACF83" />
      </svg>
    );
  }

  // DaVinci Resolve RGB color-wheel triad
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
      <circle cx="20" cy="14" r="5.2" fill="#3B82F6" fillOpacity="0.88" />
      <circle cx="14.5" cy="23.5" r="5.2" fill="#22C55E" fillOpacity="0.88" />
      <circle cx="25.5" cy="23.5" r="5.2" fill="#EF4444" fillOpacity="0.88" />
      <circle cx="20" cy="20.2" r="2.2" fill="#0E0E13" />
    </svg>
  );
};

interface ToolboxStripProps {
  title: string;
  subtitle: string;
}

export const ToolboxStrip: React.FC<ToolboxStripProps> = ({ title, subtitle }) => {
  const [activeTool, setActiveTool] = useState<ToolboxItem | null>(null);

  return (
    <section
      aria-label={title}
      data-testid="everyday-toolbox"
      className="w-full rounded-2xl bg-[#08080B] border border-white/10 px-6 py-5 md:px-8 md:py-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-6">
        {/* Left label block — clean hierarchy matching the studio reference */}
        <div className="lg:w-64 shrink-0">
          <h3 className="text-base font-semibold tracking-tight text-[#F5F1E8]">
            {title}
          </h3>
          <p className="mt-1 text-sm text-[#8E8980]">
            {activeTool ? `${activeTool.name} · ${activeTool.discipline}` : subtitle}
          </p>
        </div>

        {/* Right studio software icon dock */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {STUDIO_TOOLBOX_ITEMS.map((item) => {
              const isSelected = activeTool?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.name} — ${item.discipline}`}
                  aria-label={`${item.name}: ${item.discipline}`}
                  onMouseEnter={() => setActiveTool(item)}
                  onFocus={() => setActiveTool(item)}
                  onMouseLeave={() => setActiveTool(null)}
                  onClick={() => setActiveTool((prev) => (prev?.id === item.id ? null : item))}
                  className={`group relative flex items-center justify-center w-14 h-14 rounded-xl bg-[#0F0F14] border transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E6B85C] hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-[#E6B85C]/70 bg-[#15141C]'
                      : 'border-white/9 hover:border-white/25'
                  }`}
                >
                  <ToolBadgeGraphic item={item} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
