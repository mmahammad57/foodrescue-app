const DEFAULT_TIMEZONE = 'Asia/Baku';

/**
 * Convert integer qəpik from the backend API into a formatted AZN string.
 * Example: 500 -> "5.00 AZN"
 *
 * @param {number | null | undefined} qepik
 * @returns {string}
 */
export function formatPrice(qepik) {
  if (typeof qepik !== 'number' || !Number.isFinite(qepik)) {
    return '0.00 AZN';
  }
  const azn = qepik / 100;
  return `${azn.toFixed(2)} AZN`;
}

/**
 * Calculate the rounded discount percentage between original and discounted prices (in qəpik).
 * Example: calculateDiscountPercent(1000, 650) -> 35
 *
 * @param {number} originalQepik
 * @param {number} discountedQepik
 * @returns {number}
 */
export function calculateDiscountPercent(originalQepik, discountedQepik) {
  if (
    typeof originalQepik !== 'number' ||
    typeof discountedQepik !== 'number' ||
    !Number.isFinite(originalQepik) ||
    !Number.isFinite(discountedQepik) ||
    originalQepik <= 0 ||
    discountedQepik >= originalQepik
  ) {
    return 0;
  }
  return Math.round(((originalQepik - discountedQepik) / originalQepik) * 100);
}

/**
 * Format an ISO timestamp into a readable date and time string.
 * Example: "Dec 31, 2026, 14:00"
 *
 * @param {string | Date | null | undefined} isoString
 * @param {string} [timeZone='Asia/Baku']
 * @returns {string}
 */
export function formatDateTime(isoString, timeZone = DEFAULT_TIMEZONE) {
  if (!isoString) return '—';
  const date = isoString instanceof Date ? isoString : new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);
}

/**
 * Format a FoodRescue pickup window (startAt, endAt) into a concise human-readable range.
 * Same day:  "31 Dec, 14:00 – 17:00"
 * Cross day: "31 Dec, 22:00 – 1 Jan, 01:00"
 *
 * @param {string | Date | null | undefined} start
 * @param {string | Date | null | undefined} end
 * @param {string} [timeZone='Asia/Baku']
 * @returns {string}
 */
export function formatPickupWindow(start, end, timeZone = DEFAULT_TIMEZONE) {
  if (!start || !end) return '—';

  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return '—';
  }

  const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  });

  const dateFormatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone,
  });

  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  });

  const sameDay = dayKeyFormatter.format(startDate) === dayKeyFormatter.format(endDate);

  if (sameDay) {
    return `${dateFormatter.format(startDate)}, ${timeFormatter.format(startDate)} – ${timeFormatter.format(endDate)}`;
  }

  return `${dateFormatter.format(startDate)}, ${timeFormatter.format(startDate)} – ${dateFormatter.format(endDate)}, ${timeFormatter.format(endDate)}`;
}
