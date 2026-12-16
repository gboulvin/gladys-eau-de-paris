// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. DEFAULT_CONFIG mirrors the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Hours between two reads of the portal. The meter reading only changes
  // when the operator publishes one, so asking more often is pointless.
  refresh_hours: 4,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const hours = Number(raw.refresh_hours ?? DEFAULT_CONFIG.refresh_hours);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    refresh_hours: Number.isFinite(hours) && hours >= 1 ? Math.min(hours, 24) : 4,
  };
}
