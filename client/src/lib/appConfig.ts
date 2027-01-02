/** GA4 measurement ID of this deployment, or null when analytics is off. */
export const analyticsId: Promise<string | null> = fetch('/api/config')
  .then((response) => (response.ok ? response.json() : null))
  .then((config: { analyticsId?: string | null } | null) => config?.analyticsId ?? null)
  .catch(() => null);
