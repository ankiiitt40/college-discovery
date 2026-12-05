import { create } from 'zustand';
import { CollegeWithDetails, Programme } from '@shared/types/database.types';
import { ApplicationCampaign, CampaignCtaLabel } from '@shared/types/application.types';

export interface OpenApplyPayload {
  college: CollegeWithDetails;
  programme?: Programme | null;
  campaign?: ApplicationCampaign | null;
  ctaPlacement?: string;
  sourcePage?: string;
}

interface ApplicationDrawerState {
  isOpen: boolean;
  payload: OpenApplyPayload | null;
  openDrawer: (payload: OpenApplyPayload) => void;
  closeDrawer: () => void;
}

export const useApplicationDrawerStore = create<ApplicationDrawerState>((set) => ({
  isOpen: false,
  payload: null,
  openDrawer: (payload) => set({ isOpen: true, payload }),
  closeDrawer: () => set({ isOpen: false, payload: null }),
}));

/**
 * Computes the accurate, honest programme-specific CTA based on admission route & active campaigns.
 * Never presents a CAP-only route as direct college application unless a counselling campaign is configured.
 */
export function resolveProgrammeCta(
  programme: Programme | undefined,
  campaigns: ApplicationCampaign[] = []
): {
  label: CampaignCtaLabel;
  variant: 'primary' | 'assistance' | 'cap' | 'closed' | 'external';
  campaign: ApplicationCampaign | null;
  disabled: boolean;
} {
  if (!programme) {
    return { label: 'Apply Now', variant: 'primary', campaign: null, disabled: false };
  }

  const matchedCampaign = campaigns.find(
    (c) => c.programme_id === programme.id && (c.status === 'active' || c.status === 'closed')
  ) || null;

  if (matchedCampaign) {
    if (matchedCampaign.status === 'closed' || matchedCampaign.cta_label === 'Applications Closed') {
      return { label: 'Applications Closed', variant: 'closed', campaign: matchedCampaign, disabled: true };
    }
    if (matchedCampaign.cta_label === 'Visit Official Website' && matchedCampaign.official_apply_url) {
      return { label: 'Visit Official Website', variant: 'external', campaign: matchedCampaign, disabled: false };
    }
    return {
      label: matchedCampaign.cta_label,
      variant: programme.admission_route === 'CAP' ? 'assistance' : 'primary',
      campaign: matchedCampaign,
      disabled: false,
    };
  }

  // Default honest CTA resolution when no custom campaign overrides it
  if (programme.admission_route === 'CAP') {
    return { label: 'View CAP Process', variant: 'cap', campaign: null, disabled: false };
  }

  return { label: 'Apply via TTP', variant: 'primary', campaign: null, disabled: false };
}
