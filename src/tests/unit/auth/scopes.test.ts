import { describe, it, expect } from 'vitest';
import { DEFAULT_OAUTH_SCOPES } from '../../../auth/scopes.js';
import { getOAuthScopes } from '../../../config/AppConfig.js';

const BASE = 'https://www.googleapis.com/auth/';

describe('getOAuthScopes', () => {
  it('defaults to the full calendar scope when unset', () => {
    expect(getOAuthScopes({})).toEqual([`${BASE}calendar`]);
    expect(DEFAULT_OAUTH_SCOPES).toEqual([`${BASE}calendar`]);
  });

  it('expands short scope names', () => {
    expect(getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: 'calendar.readonly,calendar.app.created' }))
      .toEqual([`${BASE}calendar.readonly`, `${BASE}calendar.app.created`]);
  });

  it('accepts full scope URLs and trims whitespace', () => {
    expect(getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: ` ${BASE}calendar.readonly , calendar.events.owned ` }))
      .toEqual([`${BASE}calendar.readonly`, `${BASE}calendar.events.owned`]);
  });

  it('drops duplicates', () => {
    expect(getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: 'calendar.readonly,calendar.readonly' }))
      .toEqual([`${BASE}calendar.readonly`]);
  });

  it('rejects scopes outside Google Calendar', () => {
    expect(() => getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: 'cloud-platform' })).toThrow(/Unsupported/);
    expect(() => getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: `${BASE}drive` })).toThrow(/Unsupported/);
  });

  it('treats an empty string as unset', () => {
    expect(getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: '' })).toEqual([`${BASE}calendar`]);
  });

  it('rejects a value with no scopes', () => {
    expect(() => getOAuthScopes({ GOOGLE_CALENDAR_MCP_SCOPES: ' , ' })).toThrow(/empty/);
  });
});
