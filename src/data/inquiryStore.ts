import type { PortfolioWindowId } from '../scene/windowFocus';

export type PortfolioCategoryFilter = 'all' | 'graphic' | 'developing' | 'video';

export type PortfolioDescentTarget = 'overview' | 'graphic' | 'developing' | 'video' | 'contact';

export interface ProjectInquiryDraft {
  name: string;
  contact: string;
  service: string;
  budget: string;
  timeline: string;
  summary: string;
  details: string;
  sendPricingGuide: boolean;
}

export interface ProjectInquiry extends ProjectInquiryDraft {
  id: string;
  createdAt: string;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: Partial<Record<'name' | 'contact' | 'summary' | 'details', string>>;
}

const INQUIRIES_STORAGE_KEY = 'nocturne_project_inquiries_v1';

/**
 * Maps any 3D Sanctuary stained-glass window click (including the central main Gothic window)
 * to the exact 2D Portfolio landing target & active gallery category filter.
 */
export function resolveWindowTo2DTarget(
  windowId: PortfolioWindowId | 'main'
): { target: PortfolioDescentTarget; filter: PortfolioCategoryFilter; scrollAnchor: string } {
  switch (windowId) {
    case 'design':
      return { target: 'graphic', filter: 'graphic', scrollAnchor: 'portfolio-gallery' };
    case 'engineering':
      return { target: 'developing', filter: 'developing', scrollAnchor: 'portfolio-gallery' };
    case 'video':
      return { target: 'video', filter: 'video', scrollAnchor: 'portfolio-gallery' };
    case 'contact':
      return { target: 'contact', filter: 'all', scrollAnchor: 'portfolio-inquiry' };
    case 'main':
    default:
      return { target: 'overview', filter: 'all', scrollAnchor: 'portfolio-top' };
  }
}

/**
 * Validates a direct client project request submitted via the 2D Portfolio inquiry form.
 * Accepts either a valid email address or a social/Telegram handle (`@username` / link).
 */
export function validateProjectInquiry(draft: ProjectInquiryDraft): InquiryValidationResult {
  const errors: InquiryValidationResult['errors'] = {};

  if (draft.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  const contact = draft.contact.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isHandleOrPhone = /^@[a-zA-Z0-9_.-]{3,}$/.test(contact) || /^\+?[0-9\s-]{8,}$/.test(contact);
  if (!isEmail && !isHandleOrPhone) {
    errors.contact = 'Enter a valid email address, @telegram handle, or phone number.';
  }

  if (draft.summary.trim().length < 3) {
    errors.summary = 'Tell us briefly what you are looking for.';
  }

  if (draft.details.trim().length < 12) {
    errors.details = 'Share a few sentences about your project scope or goals.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function loadProjectInquiries(): ProjectInquiry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProjectInquiry[]) : [];
  } catch {
    return [];
  }
}

export function saveProjectInquiry(draft: ProjectInquiryDraft): ProjectInquiry {
  const record: ProjectInquiry = {
    ...draft,
    name: draft.name.trim(),
    contact: draft.contact.trim(),
    summary: draft.summary.trim(),
    details: draft.details.trim(),
    id: `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = loadProjectInquiries();
      window.localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify([record, ...existing]));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return record;
}
