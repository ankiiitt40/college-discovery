'use client';

import { ShoppingBag } from 'lucide-react';
import { useCollegeCartStore } from '@/lib/stores/useCollegeCartStore';

export function AddToCartButton({
  collegeId,
  collegeName,
  shortCode,
  city,
  programmeName,
}: {
  collegeId: string;
  collegeName: string;
  shortCode: string;
  city: string;
  programmeName?: string;
}) {
  const items = useCollegeCartStore((s) => s.items);
  const addItem = useCollegeCartStore((s) => s.addItem);
  const removeItem = useCollegeCartStore((s) => s.removeItem);
  const setOpen = useCollegeCartStore((s) => s.setOpen);
  const inCart = items.some((i) => i.collegeId === collegeId);

  return (
    <button
      type="button"
      onClick={() => {
        if (inCart) {
          removeItem(collegeId);
        } else {
          addItem({ collegeId, collegeName, shortCode, city, programmeName });
          setOpen(true);
        }
      }}
      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all border ${
        inCart
          ? 'bg-[#D9F36D] text-[#123C35] border-[#123C35]'
          : 'bg-[#123C35] text-white border-[#123C35] hover:bg-[#1B544B]'
      }`}
    >
      <ShoppingBag className="w-3.5 h-3.5" />
      <span>{inCart ? 'In Cart' : 'Add to Cart'}</span>
    </button>
  );
}
