import { ConfigError } from '../config/AppConfig.js';

/**
 * OAuth scopes requested during sign-in.
 *
 * GOOGLE_CALENDAR_MCP_SCOPES (read via getOAuthScopes in config/AppConfig.ts) narrows what the stored token can do, e.g.
 * "calendar.readonly,calendar.app.created" reads every calendar but only writes
 * to calendars this app created. Unset keeps the full "calendar" scope.
 */
const SCOPE_BASE = 'https://www.googleapis.com/auth/';

// Calendar API scopes only, so a typo cannot widen access to other Google services.
const SUPPORTED_SCOPES = new Set([
  'calendar',
  'calendar.readonly',
  'calendar.events',
  'calendar.events.readonly',
  'calendar.events.owned',
  'calendar.events.owned.readonly',
  'calendar.events.freebusy',
  'calendar.events.public.readonly',
  'calendar.app.created',
  'calendar.calendars',
  'calendar.calendars.readonly',
  'calendar.calendarlist',
  'calendar.calendarlist.readonly',
  'calendar.freebusy',
  'calendar.settings.readonly',
  'calendar.acls',
  'calendar.acls.readonly',
].map(name => `${SCOPE_BASE}${name}`));

export const DEFAULT_OAUTH_SCOPES: readonly string[] = Object.freeze([`${SCOPE_BASE}calendar`]);

export function parseOAuthScopes(raw: string | undefined): string[] {
  if (raw === undefined) {
    return [...DEFAULT_OAUTH_SCOPES];
  }

  const scopes = raw
    .split(',')
    .map(scope => scope.trim())
    .filter(scope => scope.length > 0)
    .map(scope => (scope.startsWith('https://') ? scope : `${SCOPE_BASE}${scope}`));

  if (scopes.length === 0) {
    throw new ConfigError('GOOGLE_CALENDAR_MCP_SCOPES is set but empty');
  }

  const unsupported = scopes.filter(scope => !SUPPORTED_SCOPES.has(scope));
  if (unsupported.length > 0) {
    throw new ConfigError(`Unsupported scope(s) in GOOGLE_CALENDAR_MCP_SCOPES: ${unsupported.join(', ')}`);
  }

  return [...new Set(scopes)];
}
