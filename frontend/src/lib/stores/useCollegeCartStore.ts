import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartCollegeItem {
  collegeId: string;
  collegeName: string;
  shortCode: string;
  city: string;
  programmeName?: string;
}

interface CollegeCartState {
  items: CartCollegeItem[];
  isOpen: boolean;
  addItem: (item: CartCollegeItem) => void;
  removeItem: (collegeId: string) => void;
  clearCart: () => void;
  setOpen: (open: boolean) => void;
}

export const useCollegeCartStore = create<CollegeCartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (item) => {
        if (get().items.some((i) => i.collegeId === item.collegeId)) return;
        set((state) => ({ items: [...state.items, item] }));
      },
      removeItem: (collegeId) =>
        set((state) => ({ items: state.items.filter((i) => i.collegeId !== collegeId) })),
      clearCart: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
    }),
    {
      name: 'brightwayz-college-cart',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
