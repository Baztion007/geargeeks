const DEFAULT_SITE_NAME = 'GearGeekz';

function cleanText(value: string): string {
  return value.replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
}

function truncateAtWord(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  const candidate = value.slice(0, maxLength + 1);
  const boundary = candidate.lastIndexOf(' ');
  return (boundary > Math.floor(maxLength * 0.65) ? candidate.slice(0, boundary) : candidate.slice(0, maxLength)).trim().replace(/[,:;—–-]+$/, '');
}

/** Return the title portion that Next's root metadata template can safely suffix once. */
export function createSeoTitle(value: string, siteName = DEFAULT_SITE_NAME, maxLength = 60): string {
  let base = cleanText(value);
  while (base.toLowerCase().endsWith(siteName.toLowerCase())) {
    base = base.slice(0, -siteName.length).trim().replace(/[|—-]\\s*$/, '').trim();
  }
  const available = Math.max(20, maxLength - siteName.length - 3);
  return truncateAtWord(base, available);
}

/** Keep descriptions useful and within the common 70–160 character search snippet range. */
export function createSeoDescription(value: string, supplement = 'Explore related products and practical buying guidance.', minLength = 70, maxLength = 160): string {
  let description = cleanText(value);
  if (description.length < minLength) description = cleanText(description + ' ' + supplement);
  if (description.length > maxLength) description = truncateAtWord(description, maxLength);
  return description;
}
