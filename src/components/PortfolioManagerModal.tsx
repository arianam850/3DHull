import React, { useState } from 'react';
import { BookOpen, Film, Frame, Plus, Trash2, Upload, X } from 'lucide-react';
import type {
  DevelopingWorkItem,
  DisciplineRoomId,
  GraphicWorkItem,
  PortfolioData,
  VideoWorkItem,
} from '../data/portfolioTypes';
import {
  validateDevelopingInput,
  validateGraphicInput,
  validateVideoInput,
} from '../data/portfolioValidation';
import { saveMediaFile } from '../data/portfolioStore';

interface PortfolioManagerModalProps {
  open: boolean;
  initialTab: DisciplineRoomId;
  portfolio: PortfolioData;
  dir: 'ltr' | 'rtl';
  onClose: () => void;
  onAddGraphic: (item: GraphicWorkItem) => void;
  onRemoveGraphic: (id: string) => void;
  onAddDeveloping: (item: DevelopingWorkItem) => void;
  onRemoveDeveloping: (id: string) => void;
  onAddVideo: (item: VideoWorkItem) => void;
  onRemoveVideo: (id: string) => void;
}

export const PortfolioManagerModal: React.FC<PortfolioManagerModalProps> = ({
  open,
  initialTab,
  portfolio,
  dir,
  onClose,
  onAddGraphic,
  onRemoveGraphic,
  onAddDeveloping,
  onRemoveDeveloping,
  onAddVideo,
  onRemoveVideo,
}) => {
  const [tab, setTab] = useState<DisciplineRoomId>(initialTab);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);

  // Graphic Design form state
  const [gTitle, setGTitle] = useState('');
  const [gSubtitle, setGSubtitle] = useState('');
  const [gCategory, setGCategory] = useState('Brand Identity');
  const [gYear, setGYear] = useState('2026');
  const [gDesc, setGDesc] = useState('');
  const [gImageRef, setGImageRef] = useState('');

  // Developing Codex Book form state
  const [dTitle, setDTitle] = useState('');
  const [dRole, setDRole] = useState('Lead Developer');
  const [dYear, setDYear] = useState('2026');
  const [dStack, setDStack] = useState('TypeScript, React, Three.js');
  const [dDesc, setDDesc] = useState('');
  const [dImageRef, setDImageRef] = useState('');
  const [dVideoRef, setDVideoRef] = useState('');
  const [dLiveUrl, setDLiveUrl] = useState('');
  const [dRepoUrl, setDRepoUrl] = useState('');

  // Video Editing Magic Mirror form state
  const [vTitle, setVTitle] = useState('');
  const [vClient, setVClient] = useState('Studio Production');
  const [vRole, setVRole] = useState('Lead Editor & Colorist');
  const [vDuration, setVDuration] = useState('00:24');
  const [vYear, setVYear] = useState('2026');
  const [vDesc, setVDesc] = useState('');
  const [vVideoRef, setVVideoRef] = useState('');

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setErrors({});
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleFileUpload = async (
    file: File | undefined,
    setter: (val: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const ref = await saveMediaFile(file);
      setter(ref);
    } finally {
      setUploading(false);
    }
  };

  const submitGraphic = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateGraphicInput({ title: gTitle, description: gDesc });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    onAddGraphic({
      id: `gfx-${Date.now()}`,
      title: gTitle.trim(),
      subtitle: gSubtitle.trim() || 'Visual Craft',
      category: gCategory.trim() || 'Graphic Design',
      year: gYear.trim() || '2026',
      description: gDesc.trim(),
      imageUrl: gImageRef.trim() || undefined,
      artPreset: 'monolith',
      accentColor: '#e6b85c',
    });
    setGTitle('');
    setGSubtitle('');
    setGDesc('');
    setGImageRef('');
  };

  const submitDeveloping = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateDevelopingInput({ title: dTitle, description: dDesc });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    onAddDeveloping({
      id: `dev-${Date.now()}`,
      title: dTitle.trim(),
      role: dRole.trim() || 'Developer',
      year: dYear.trim() || '2026',
      stack: dStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: dDesc.trim(),
      imageUrl: dImageRef.trim() || undefined,
      videoUrl: dVideoRef.trim() || undefined,
      liveUrl: dLiveUrl.trim() || undefined,
      repoUrl: dRepoUrl.trim() || undefined,
      artPreset: 'shader',
    });
    setDTitle('');
    setDDesc('');
    setDImageRef('');
    setDVideoRef('');
    setDLiveUrl('');
    setDRepoUrl('');
  };

  const submitVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateVideoInput({ title: vTitle, description: vDesc });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    onAddVideo({
      id: `vid-${Date.now()}`,
      title: vTitle.trim(),
      client: vClient.trim() || 'Independent',
      role: vRole.trim() || 'Editor',
      duration: vDuration.trim() || '00:20',
      year: vYear.trim() || '2026',
      description: vDesc.trim(),
      videoUrl: vVideoRef.trim() || undefined,
      reelPreset: 'eclipse',
      accentColor: '#e6b85c',
    });
    setVTitle('');
    setVDesc('');
    setVVideoRef('');
  };

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio Studio Manager"
      data-testid="portfolio-manager-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80"
    >
      <div className="w-[min(920px,96vw)] max-h-[90vh] flex flex-col bg-[#0C0B12] border border-[#E6B85C]/35 rounded-lg shadow-[0_28px_80px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#F5F1E8]">
              Studio Portfolio Manager
            </h2>
            <p className="text-xs text-[#A8A196]">
              Add works, descriptions, photos, or videos — the 3D Corridor, Codex Book, and Magic
              Mirror update immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Portfolio Manager"
            className="p-2 text-[#A8A196] hover:text-[#F5F1E8] rounded border border-white/12 hover:border-white/30 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chamber Tabs */}
        <div role="tablist" className="flex border-b border-white/10 px-6 gap-2 bg-[#09080E]">
          {[
            { id: 'corridor' as const, label: `Graphic Frames (${portfolio.graphic.length})`, Icon: Frame },
            { id: 'library' as const, label: `Developing Book (${portfolio.developing.length})`, Icon: BookOpen },
            { id: 'mirror' as const, label: `Magic Mirror Videos (${portfolio.video.length})`, Icon: Film },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                setErrors({});
              }}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                tab === id
                  ? 'border-[#E6B85C] text-[#F9E3B0]'
                  : 'border-transparent text-[#9E988E] hover:text-[#F5F1E8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden={true} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body: 2-column (Add New Work form + Existing Works list) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* LEFT: Add Form */}
          <div>
            {tab === 'corridor' && (
              <form onSubmit={submitGraphic} className="space-y-3.5" noValidate>
                <h3 className="text-sm font-medium text-[#E6B85C]">
                  Add New Corridor Frame (Extends Gallery)
                </h3>
                <div>
                  <label htmlFor="gfx-title" className="block text-xs text-[#C8C2B8] mb-1">
                    Project Title *
                  </label>
                  <input
                    id="gfx-title"
                    type="text"
                    value={gTitle}
                    onChange={(e) => setGTitle(e.target.value)}
                    placeholder="e.g. Aurelia Typeface System"
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="gfx-cat" className="block text-xs text-[#C8C2B8] mb-1">
                      Category
                    </label>
                    <input
                      id="gfx-cat"
                      type="text"
                      value={gCategory}
                      onChange={(e) => setGCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="gfx-year" className="block text-xs text-[#C8C2B8] mb-1">
                      Year
                    </label>
                    <input
                      id="gfx-year"
                      type="text"
                      value={gYear}
                      onChange={(e) => setGYear(e.target.value)}
                      className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="gfx-sub" className="block text-xs text-[#C8C2B8] mb-1">
                    Subtitle
                  </label>
                  <input
                    id="gfx-sub"
                    type="text"
                    value={gSubtitle}
                    onChange={(e) => setGSubtitle(e.target.value)}
                    placeholder="e.g. Poster & Packaging Direction"
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gfx-desc" className="block text-xs text-[#C8C2B8] mb-1">
                    Description *
                  </label>
                  <textarea
                    id="gfx-desc"
                    rows={3}
                    value={gDesc}
                    onChange={(e) => setGDesc(e.target.value)}
                    placeholder="Describe the concept, craft, and visual direction..."
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-400">{errors.description}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="gfx-img" className="block text-xs text-[#C8C2B8] mb-1">
                    Artwork Image (Upload or URL)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="gfx-img"
                      type="text"
                      value={gImageRef}
                      onChange={(e) => setGImageRef(e.target.value)}
                      placeholder="https://... or upload below"
                      className="flex-1 px-3 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#F5E3BC] bg-[#191622] border border-[#E6B85C]/40 rounded cursor-pointer hover:border-[#E6B85C]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], setGImageRef)}
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0E0B08] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Frame to Corridor</span>
                </button>
              </form>
            )}

            {tab === 'library' && (
              <form onSubmit={submitDeveloping} className="space-y-3" noValidate>
                <h3 className="text-sm font-medium text-[#E6B85C]">
                  Add New Developing Book Page (Text, Photo &amp; Video)
                </h3>
                <div>
                  <label htmlFor="dev-title" className="block text-xs text-[#C8C2B8] mb-1">
                    Project Title *
                  </label>
                  <input
                    id="dev-title"
                    type="text"
                    value={dTitle}
                    onChange={(e) => setDTitle(e.target.value)}
                    placeholder="e.g. Real-Time Raymarcher Studio"
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dev-role" className="block text-xs text-[#C8C2B8] mb-1">
                      Role
                    </label>
                    <input
                      id="dev-role"
                      type="text"
                      value={dRole}
                      onChange={(e) => setDRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="dev-year" className="block text-xs text-[#C8C2B8] mb-1">
                      Year
                    </label>
                    <input
                      id="dev-year"
                      type="text"
                      value={dYear}
                      onChange={(e) => setDYear(e.target.value)}
                      className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dev-stack" className="block text-xs text-[#C8C2B8] mb-1">
                    Tech Stack (comma separated)
                  </label>
                  <input
                    id="dev-stack"
                    type="text"
                    value={dStack}
                    onChange={(e) => setDStack(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="dev-desc" className="block text-xs text-[#C8C2B8] mb-1">
                    Project Description *
                  </label>
                  <textarea
                    id="dev-desc"
                    rows={3}
                    value={dDesc}
                    onChange={(e) => setDDesc(e.target.value)}
                    placeholder="Explain the architecture, challenges solved, and outcomes..."
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-400">{errors.description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <div className="flex gap-2">
                    <input
                      aria-label="Developing project photo URL"
                      type="text"
                      value={dImageRef}
                      onChange={(e) => setDImageRef(e.target.value)}
                      placeholder="Photo URL (optional)"
                      className="flex-1 px-3 py-1.5 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#F5E3BC] bg-[#191622] border border-[#E6B85C]/40 rounded cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], setDImageRef)}
                      />
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <input
                      aria-label="Developing project video URL"
                      type="text"
                      value={dVideoRef}
                      onChange={(e) => setDVideoRef(e.target.value)}
                      placeholder="Demo Video URL / YouTube / MP4 (optional)"
                      className="flex-1 px-3 py-1.5 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#F5E3BC] bg-[#191622] border border-[#E6B85C]/40 rounded cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Video</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], setDVideoRef)}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    aria-label="Live URL"
                    type="url"
                    value={dLiveUrl}
                    onChange={(e) => setDLiveUrl(e.target.value)}
                    placeholder="Live URL (optional)"
                    className="px-3 py-1.5 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  <input
                    aria-label="GitHub Repo URL"
                    type="url"
                    value={dRepoUrl}
                    onChange={(e) => setDRepoUrl(e.target.value)}
                    placeholder="GitHub URL (optional)"
                    className="px-3 py-1.5 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0E0B08] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Page to Codex Book</span>
                </button>
              </form>
            )}

            {tab === 'mirror' && (
              <form onSubmit={submitVideo} className="space-y-3.5" noValidate>
                <h3 className="text-sm font-medium text-[#E6B85C]">
                  Add New Magic Mirror Video Reel
                </h3>
                <div>
                  <label htmlFor="vid-title" className="block text-xs text-[#C8C2B8] mb-1">
                    Video Title *
                  </label>
                  <input
                    id="vid-title"
                    type="text"
                    value={vTitle}
                    onChange={(e) => setVTitle(e.target.value)}
                    placeholder="e.g. Obsidian Fashion Commercial"
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="vid-client" className="block text-xs text-[#C8C2B8] mb-1">
                      Client
                    </label>
                    <input
                      id="vid-client"
                      type="text"
                      value={vClient}
                      onChange={(e) => setVClient(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="vid-dur" className="block text-xs text-[#C8C2B8] mb-1">
                      Duration
                    </label>
                    <input
                      id="vid-dur"
                      type="text"
                      value={vDuration}
                      onChange={(e) => setVDuration(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="vid-year" className="block text-xs text-[#C8C2B8] mb-1">
                      Year
                    </label>
                    <input
                      id="vid-year"
                      type="text"
                      value={vYear}
                      onChange={(e) => setVYear(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="vid-role" className="block text-xs text-[#C8C2B8] mb-1">
                    Role
                  </label>
                  <input
                    id="vid-role"
                    type="text"
                    value={vRole}
                    onChange={(e) => setVRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="vid-desc" className="block text-xs text-[#C8C2B8] mb-1">
                    Description *
                  </label>
                  <textarea
                    id="vid-desc"
                    rows={3}
                    value={vDesc}
                    onChange={(e) => setVDesc(e.target.value)}
                    placeholder="Explain the editing rhythm, color grading, and storytelling..."
                    className="w-full px-3 py-2 text-sm text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-400">{errors.description}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="vid-src" className="block text-xs text-[#C8C2B8] mb-1">
                    Video File (Upload MP4/WebM) or YouTube/Vimeo/MP4 URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="vid-src"
                      type="text"
                      value={vVideoRef}
                      onChange={(e) => setVVideoRef(e.target.value)}
                      placeholder="https://youtube.com/... or upload video"
                      className="flex-1 px-3 py-2 text-xs text-[#F5F1E8] bg-[#14131C] border border-white/15 rounded focus:border-[#E6B85C] outline-none"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#F5E3BC] bg-[#191622] border border-[#E6B85C]/40 rounded cursor-pointer hover:border-[#E6B85C]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e.target.files?.[0], setVVideoRef)}
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0E0B08] bg-[#E6B85C] hover:bg-[#F3CC7A] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Video to Magic Mirror</span>
                </button>
              </form>
            )}
          </div>

          {/* RIGHT: Live List of Existing Portfolio Entries */}
          <div className="border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
            <h3 className="text-sm font-medium text-[#F5F1E8] mb-3">
              Published Items ({tab === 'corridor' ? portfolio.graphic.length : tab === 'library' ? portfolio.developing.length : portfolio.video.length})
            </h3>
            <div className="space-y-2.5">
              {tab === 'corridor' &&
                portfolio.graphic.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 bg-[#13121B] border border-white/10 rounded-md"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-[#E6B85C]">
                        FRAME 0{idx + 1} · {item.year}
                      </span>
                      <p className="text-sm font-medium text-[#F5F1E8] truncate">{item.title}</p>
                      <p className="text-xs text-[#9E988E] line-clamp-1">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveGraphic(item.id)}
                      aria-label={`Delete '${item.title}'`}
                      className="p-1.5 text-[#9E988E] hover:text-red-400 rounded hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

              {tab === 'library' &&
                portfolio.developing.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 bg-[#13121B] border border-white/10 rounded-md"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-[#E6B85C]">
                        PAGE 0{idx + 1} · {item.year}
                      </span>
                      <p className="text-sm font-medium text-[#F5F1E8] truncate">{item.title}</p>
                      <p className="text-xs text-[#9E988E] line-clamp-1">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveDeveloping(item.id)}
                      aria-label={`Delete '${item.title}'`}
                      className="p-1.5 text-[#9E988E] hover:text-red-400 rounded hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

              {tab === 'mirror' &&
                portfolio.video.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 bg-[#13121B] border border-white/10 rounded-md"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-[#E6B85C]">
                        REEL 0{idx + 1} · {item.duration}
                      </span>
                      <p className="text-sm font-medium text-[#F5F1E8] truncate">{item.title}</p>
                      <p className="text-xs text-[#9E988E] line-clamp-1">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveVideo(item.id)}
                      aria-label={`Delete '${item.title}'`}
                      className="p-1.5 text-[#9E988E] hover:text-red-400 rounded hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
