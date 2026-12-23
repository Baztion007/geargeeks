export const CAMPAIGN_ATTRIBUTION_KEY = 'geargeekz:campaign-attribution:v1';

export type CampaignAttribution = {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
};

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const PARAMETER_MAP = {
  utmSource: 'utm_source',
  utmMedium: 'utm_medium',
  utmCampaign: 'utm_campaign',
  utmTerm: 'utm_term',
  utmContent: 'utm_content',
} as const;

export function resolveCampaignAttribution(
  search: URLSearchParams,
  storage?: StorageLike,
): CampaignAttribution {
  const stored: Partial<CampaignAttribution> = {};
  try {
    const raw = storage?.getItem(CAMPAIGN_ATTRIBUTION_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const key of Object.keys(PARAMETER_MAP) as Array<keyof CampaignAttribution>) {
          const value = (parsed as Record<string, unknown>)[key];
          if (typeof value === 'string') stored[key] = value.slice(0, 120);
        }
      }
    }
  } catch {
    // Storage can be disabled or contain malformed data; attribution is best-effort.
  }

  const resolved = {} as CampaignAttribution;
  for (const key of Object.keys(PARAMETER_MAP) as Array<keyof CampaignAttribution>) {
    const current = (search.get(PARAMETER_MAP[key]) || '').trim().slice(0, 120);
    resolved[key] = current || stored[key] || '';
  }

  if (Object.values(resolved).some(Boolean)) {
    try {
      storage?.setItem(CAMPAIGN_ATTRIBUTION_KEY, JSON.stringify(resolved));
    } catch {
      // Tracking must continue without browser storage.
    }
  }

  return resolved;
}
