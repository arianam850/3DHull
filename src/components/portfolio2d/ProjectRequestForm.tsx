import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Github, Linkedin, Mail, Send } from 'lucide-react';
import {
  saveProjectInquiry,
  validateProjectInquiry,
  type ProjectInquiry,
  type ProjectInquiryDraft,
} from '../../data/inquiryStore';

interface ProjectRequestFormProps {
  prefillService?: string;
  prefillSummary?: string;
  dir: 'ltr' | 'rtl';
  copy: {
    heading: string;
    subtitle: string;
    stepDetails: string;
    stepProject: string;
    stepScope: string;
    stepPricing: string;
    namePlaceholder: string;
    contactPlaceholder: string;
    summaryPlaceholder: string;
    detailsPlaceholder: string;
    pricingConsent: string;
    submitLabel: string;
    successTitle: string;
    successBody: string;
    sendAnother: string;
    copyEmail: string;
    copiedEmail: string;
  };
  onInquirySubmitted?: (inquiry: ProjectInquiry) => void;
}

const SERVICE_OPTIONS = [
  'Graphic & Brand Identity',
  'Web & Interactive Developing',
  'Video Editing & Motion',
  '3D, Unreal / Unity & Roblox',
  'Full Creative Package',
] as const;

const BUDGET_OPTIONS = [
  'Under $1,000',
  '$1,000 – $3,000',
  '$3,000 – $8,000',
  '$8,000+',
] as const;

const TIMELINE_OPTIONS = [
  '1–2 Weeks',
  '3–6 Weeks',
  '2+ Months',
  'Flexible',
] as const;

export const ProjectRequestForm: React.FC<ProjectRequestFormProps> = ({
  prefillService,
  prefillSummary,
  dir,
  copy,
  onInquirySubmitted,
}) => {
  const [draft, setDraft] = useState<ProjectInquiryDraft>({
    name: '',
    contact: '',
    service: prefillService || SERVICE_OPTIONS[0],
    budget: BUDGET_OPTIONS[1],
    timeline: TIMELINE_OPTIONS[1],
    summary: prefillSummary || '',
    details: '',
    sendPricingGuide: true,
  });

  const [errors, setErrors] = useState<
    Partial<Record<'name' | 'contact' | 'summary' | 'details', string>>
  >({});
  const [submittedRecord, setSubmittedRecord] = useState<ProjectInquiry | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    if (prefillService || prefillSummary) {
      setDraft((prev) => ({
        ...prev,
        service: prefillService || prev.service,
        summary: prefillSummary || prev.summary,
      }));
      setSubmittedRecord(null);
    }
  }, [prefillService, prefillSummary]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProjectInquiry(draft);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    const saved = saveProjectInquiry(draft);
    setSubmittedRecord(saved);
    onInquirySubmitted?.(saved);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('hello@nocturne.studio');
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      setEmailCopied(false);
    }
  };

  return (
    <section
      id="portfolio-inquiry"
      data-testid="project-inquiry-section"
      dir={dir}
      className="pt-20 pb-16 border-t border-white/10"
    >
      <div className="max-w-3xl mx-auto">
        <h2
          className="text-3xl md:text-5xl font-semibold tracking-tight text-[#F5F1E8]"
          style={{ textWrap: 'balance' }}
        >
          {copy.heading}
        </h2>
        <p className="mt-3 text-base text-[#9A948A] leading-relaxed max-w-2xl">
          {copy.subtitle}
        </p>

        {submittedRecord ? (
          <div
            data-testid="inquiry-confirmation"
            className="mt-10 rounded-2xl bg-[#0B0B10] border border-[#E6B85C]/40 p-8"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#E6B85C]/15 border border-[#E6B85C]/50 text-[#E6B85C]">
                <Check className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-xl font-semibold text-[#F5F1E8]">{copy.successTitle}</h3>
                <p className="text-xs font-mono text-[#A8A196] mt-0.5 tabular-nums">
                  Ref {submittedRecord.id.toUpperCase()}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm text-[#C8C2B8] leading-relaxed">{copy.successBody}</p>

            <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#8E8980] block">Client</span>
                <span className="text-[#F5F1E8] font-medium mt-0.5 block">
                  {submittedRecord.name} · {submittedRecord.contact}
                </span>
              </div>
              <div>
                <span className="text-[#8E8980] block">Discipline</span>
                <span className="text-[#F5F1E8] font-medium mt-0.5 block">
                  {submittedRecord.service}
                </span>
              </div>
              <div>
                <span className="text-[#8E8980] block">Budget &amp; Timeline</span>
                <span className="text-[#F5F1E8] font-medium mt-0.5 block tabular-nums">
                  {submittedRecord.budget} · {submittedRecord.timeline}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubmittedRecord(null);
                  setDraft({
                    name: '',
                    contact: '',
                    service: SERVICE_OPTIONS[0],
                    budget: BUDGET_OPTIONS[1],
                    timeline: TIMELINE_OPTIONS[1],
                    summary: '',
                    details: '',
                    sendPricingGuide: true,
                  });
                }}
                className="px-4 py-2 text-xs font-medium text-[#F5F1E8] bg-[#14141B] border border-white/14 hover:border-[#E6B85C]/60 rounded-lg transition-colors cursor-pointer"
              >
                {copy.sendAnother}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-9">
            {/* 01. Your Details */}
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.06em] text-[#E6B85C] mb-3.5">
                {copy.stepDetails}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <input
                    type="text"
                    name="name"
                    data-testid="inquiry-name-input"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder={copy.namePlaceholder}
                    aria-label={copy.namePlaceholder}
                    aria-invalid={Boolean(errors.name)}
                    className="w-full px-4 py-3.5 text-sm text-[#F5F1E8] placeholder:text-[#74706A] bg-[#0B0B0F] border border-white/14 hover:border-white/25 focus:border-[#E6B85C] rounded-xl focus:outline-none transition-colors"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-[#F87171]">{errors.name}</p>
                  )}
                </div>

                <div>
                  <input
                    type="text"
                    name="contact"
                    data-testid="inquiry-contact-input"
                    value={draft.contact}
                    onChange={(e) => setDraft({ ...draft, contact: e.target.value })}
                    placeholder={copy.contactPlaceholder}
                    aria-label={copy.contactPlaceholder}
                    aria-invalid={Boolean(errors.contact)}
                    className="w-full px-4 py-3.5 text-sm text-[#F5F1E8] placeholder:text-[#74706A] bg-[#0B0B0F] border border-white/14 hover:border-white/25 focus:border-[#E6B85C] rounded-xl focus:outline-none transition-colors"
                  />
                  {errors.contact && (
                    <p className="mt-1.5 text-xs text-[#F87171]">{errors.contact}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 02. The Project */}
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.06em] text-[#E6B85C] mb-3.5">
                {copy.stepProject}
              </p>

              {/* Selectable discipline buttons */}
              <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Service category">
                {SERVICE_OPTIONS.map((option) => {
                  const active = draft.service === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setDraft({ ...draft, service: option })}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#E6B85C] text-[#09090D] border-[#E6B85C]'
                          : 'bg-[#0B0B0F] text-[#C8C2B8] border-white/12 hover:border-white/30 hover:text-[#F5F1E8]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4">
                <div>
                  <input
                    type="text"
                    name="summary"
                    data-testid="inquiry-summary-input"
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                    placeholder={copy.summaryPlaceholder}
                    aria-label={copy.summaryPlaceholder}
                    aria-invalid={Boolean(errors.summary)}
                    className="w-full px-4 py-3.5 text-sm text-[#F5F1E8] placeholder:text-[#74706A] bg-[#0B0B0F] border border-white/14 hover:border-white/25 focus:border-[#E6B85C] rounded-xl focus:outline-none transition-colors"
                  />
                  {errors.summary && (
                    <p className="mt-1.5 text-xs text-[#F87171]">{errors.summary}</p>
                  )}
                </div>

                <div>
                  <textarea
                    name="details"
                    rows={5}
                    data-testid="inquiry-details-input"
                    value={draft.details}
                    onChange={(e) => setDraft({ ...draft, details: e.target.value })}
                    placeholder={copy.detailsPlaceholder}
                    aria-label={copy.detailsPlaceholder}
                    aria-invalid={Boolean(errors.details)}
                    className="w-full px-4 py-3.5 text-sm text-[#F5F1E8] placeholder:text-[#74706A] bg-[#0B0B0F] border border-white/14 hover:border-white/25 focus:border-[#E6B85C] rounded-xl focus:outline-none transition-colors resize-y"
                  />
                  {errors.details && (
                    <p className="mt-1.5 text-xs text-[#F87171]">{errors.details}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 03. Budget & Timeline */}
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.06em] text-[#E6B85C] mb-3.5">
                {copy.stepScope}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <span className="text-xs text-[#8E8980] block mb-2">Estimated Budget</span>
                  <div className="grid grid-cols-2 gap-2">
                    {BUDGET_OPTIONS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setDraft({ ...draft, budget: b })}
                        className={`px-3 py-2.5 text-xs font-medium font-mono tabular-nums rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                          draft.budget === b
                            ? 'bg-[#1A1610] text-[#F5E3BC] border-[#E6B85C]'
                            : 'bg-[#0B0B0F] text-[#A8A196] border-white/10 hover:border-white/25 hover:text-[#F5F1E8]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs text-[#8E8980] block mb-2">Target Timeline</span>
                  <div className="grid grid-cols-2 gap-2">
                    {TIMELINE_OPTIONS.map((tl) => (
                      <button
                        key={tl}
                        type="button"
                        onClick={() => setDraft({ ...draft, timeline: tl })}
                        className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                          draft.timeline === tl
                            ? 'bg-[#1A1610] text-[#F5E3BC] border-[#E6B85C]'
                            : 'bg-[#0B0B0F] text-[#A8A196] border-white/10 hover:border-white/25 hover:text-[#F5F1E8]'
                        }`}
                      >
                        {tl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 04. Pricing Guide & Direct Submit */}
            <div>
              <p className="font-mono text-xs font-medium tracking-[0.06em] text-[#E6B85C] mb-3.5">
                {copy.stepPricing}
              </p>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={draft.sendPricingGuide}
                  onChange={(e) =>
                    setDraft({ ...draft, sendPricingGuide: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 rounded accent-[#E6B85C] cursor-pointer"
                />
                <span className="text-sm text-[#D8D2C6] group-hover:text-[#F5F1E8] transition-colors">
                  {copy.pricingConsent}
                </span>
              </label>

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/10">
                <button
                  type="submit"
                  data-testid="inquiry-submit-btn"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#09090D] bg-[#E6B85C] hover:bg-[#F2CB78] rounded-xl transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B85C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507]"
                >
                  <span>{copy.submitLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                {/* Direct fast channels for clients who prefer instant chat */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#A8A196]">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0D0D12] border border-white/10 hover:border-white/25 text-[#D8D2C6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {emailCopied ? (
                      <Check className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    )}
                    <span>{emailCopied ? copy.copiedEmail : copy.copyEmail}</span>
                  </button>
                  <a
                    href="https://t.me"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    <span>Telegram</span>
                  </a>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
                  >
                    <Github className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
                  >
                    <Linkedin className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href="mailto:hello@nocturne.studio"
                    className="inline-flex items-center gap-1.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#E6B85C]" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
