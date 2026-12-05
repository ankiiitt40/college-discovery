import { create } from 'zustand';

export interface SelectedCompareProgramme {
  collegeId: string;
  collegeName: string;
  shortCode: string;
  programmeId: string;
  programmeName: string;
  degreeType: string;
  thumbnailUrl?: string | null;
}

interface CompareStoreState {
  selectedItems: SelectedCompareProgramme[];
  isTrayCollapsed: boolean;
  addProgramme: (item: SelectedCompareProgramme) => boolean;
  removeProgramme: (programmeId: string) => void;
  clearAll: () => void;
  setTrayCollapsed: (collapsed: boolean) => void;
  toggleTray: () => void;
}

const STORAGE_KEY = 'ttp_compare_tray_items';

function loadInitialState(): SelectedCompareProgramme[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const useCompareStore = create<CompareStoreState>((set, get) => ({
  selectedItems: loadInitialState(),
  isTrayCollapsed: false,

  addProgramme: (item) => {
    const { selectedItems } = get();
    if (selectedItems.some((i) => i.programmeId === item.programmeId)) {
      return false; // Already selected
    }
    if (selectedItems.length >= 3) {
      return false; // Limit reached
    }
    const updated = [...selectedItems, item];
    set({ selectedItems: updated });
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    return true;
  },

  removeProgramme: (programmeId) => {
    const updated = get().selectedItems.filter((i) => i.programmeId !== programmeId);
    set({ selectedItems: updated });
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  },

  clearAll: () => {
    set({ selectedItems: [] });
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  },

  setTrayCollapsed: (isTrayCollapsed) => set({ isTrayCollapsed }),
  toggleTray: () => set((state) => ({ isTrayCollapsed: !state.isTrayCollapsed })),
}));
