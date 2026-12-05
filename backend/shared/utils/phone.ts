/**
 * Standardized Phone Normalization Utilities for TTP Portal
 * 
 * Rules:
 * 1. Database Storage: Pure E.164 (+919876543210)
 * 2. WhatsApp Deep Links: No plus sign (https://wa.me/919876543210)
 * 3. Indian Display: 10-digit national format (9876543210)
 */

export function normalizeToE164(phone: string): string {
  if (!phone) return '';
  // Strip all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // If 10 digits, assume Indian (+91)
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  // If 12 digits starting with 91
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  // If 11 digits starting with 0 (STD/0-prefixed Indian mobile)
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  
  // If already starts with a country code, prepend +
  return `+${digits}`;
}

export function toWhatsAppUrl(phone: string, textPrompt?: string): string {
  const digits = phone.replace(/\D/g, '');
  let waNumber = digits;
  if (digits.length === 10) {
    waNumber = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    waNumber = `91${digits.slice(1)}`;
  }
  
  const base = `https://wa.me/${waNumber}`;
  if (textPrompt) {
    return `${base}?text=${encodeURIComponent(textPrompt)}`;
  }
  return base;
}

export function toDisplayPhone(phone: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 10) {
    return digits;
  }
  return phone;
}
