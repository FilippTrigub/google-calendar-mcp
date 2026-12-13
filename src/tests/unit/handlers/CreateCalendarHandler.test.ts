import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateCalendarHandler } from '../../../handlers/core/CreateCalendarHandler.js';
import { OAuth2Client } from 'google-auth-library';
import { CalendarRegistry } from '../../../services/CalendarRegistry.js';
import { ToolSchemas } from '../../../tools/registry.js';

vi.mock('googleapis', () => ({
  google: {
    calendar: vi.fn(() => ({
      calendars: {
        insert: vi.fn()
      }
    }))
  },
  calendar_v3: {}
}));

describe('CreateCalendarHandler', () => {
  let handler: CreateCalendarHandler;
  let mockOAuth2Client: OAuth2Client;
  let mockAccounts: Map<string, OAuth2Client>;
  let mockCalendar: any;

  beforeEach(() => {
    CalendarRegistry.resetInstance();

    handler = new CreateCalendarHandler();
    mockOAuth2Client = new OAuth2Client();
    mockAccounts = new Map([['test', mockOAuth2Client]]);

    mockCalendar = {
      calendars: {
        insert: vi.fn()
      }
    };

    vi.spyOn(handler as any, 'getCalendar').mockReturnValue(mockCalendar);
  });

  it('creates a calendar with all supported fields', async () => {
    mockCalendar.calendars.insert.mockResolvedValue({
      data: {
        id: 'abc123@group.calendar.google.com',
        summary: 'Training',
        description: 'Gym plan',
        timeZone: 'Europe/Berlin',
        location: 'Berlin'
      }
    });

    const result = await handler.runTool(
      { summary: 'Training', description: 'Gym plan', timeZone: 'Europe/Berlin', location: 'Berlin' },
      mockAccounts
    );

    expect(mockCalendar.calendars.insert).toHaveBeenCalledWith({
      requestBody: {
        summary: 'Training',
        description: 'Gym plan',
        timeZone: 'Europe/Berlin',
        location: 'Berlin'
      }
    });

    const response = JSON.parse((result.content[0] as any).text);
    expect(response.calendarId).toBe('abc123@group.calendar.google.com');
    expect(response.summary).toBe('Training');
    expect(response.timeZone).toBe('Europe/Berlin');
    expect(response.accountId).toBe('test');
  });

  it('omits optional fields that were not provided', async () => {
    mockCalendar.calendars.insert.mockResolvedValue({
      data: { id: 'x@group.calendar.google.com', summary: 'Plain' }
    });

    await handler.runTool({ summary: 'Plain' }, mockAccounts);

    expect(mockCalendar.calendars.insert).toHaveBeenCalledWith({
      requestBody: { summary: 'Plain' }
    });
  });

  it('uses the requested account when several are connected', async () => {
    const workClient = new OAuth2Client();
    const accounts = new Map([['test', mockOAuth2Client], ['work', workClient]]);
    const getCalendarSpy = vi.spyOn(handler as any, 'getCalendar');
    mockCalendar.calendars.insert.mockResolvedValue({
      data: { id: 'w@group.calendar.google.com', summary: 'Work' }
    });

    const result = await handler.runTool({ account: 'work', summary: 'Work' }, accounts);

    expect(getCalendarSpy).toHaveBeenCalledWith(workClient);
    expect(JSON.parse((result.content[0] as any).text).accountId).toBe('work');
  });

  it('requires an account when several are connected and none is given', async () => {
    const accounts = new Map([['test', mockOAuth2Client], ['work', new OAuth2Client()]]);

    await expect(handler.runTool({ summary: 'Ambiguous' }, accounts)).rejects.toThrow();
    expect(mockCalendar.calendars.insert).not.toHaveBeenCalled();
  });

  it('clears the calendar registry cache so the new calendar resolves by name', async () => {
    const clearSpy = vi.spyOn(CalendarRegistry.getInstance(), 'clearCache');
    mockCalendar.calendars.insert.mockResolvedValue({
      data: { id: 'n@group.calendar.google.com', summary: 'New' }
    });

    await handler.runTool({ summary: 'New' }, mockAccounts);

    expect(clearSpy).toHaveBeenCalled();
  });

  it('surfaces Google API errors', async () => {
    const apiError = new Error('Forbidden');
    (apiError as any).code = 403;
    mockCalendar.calendars.insert.mockRejectedValue(apiError);

    await expect(handler.runTool({ summary: 'Nope' }, mockAccounts)).rejects.toThrow();
  });

  describe('schema', () => {
    it('rejects an empty summary', () => {
      expect(ToolSchemas['create-calendar'].safeParse({ summary: '' }).success).toBe(false);
    });

    it('rejects an invalid time zone', () => {
      expect(ToolSchemas['create-calendar'].safeParse({ summary: 'A', timeZone: 'Mars/Base' }).success).toBe(false);
    });

    it('accepts a minimal input', () => {
      expect(ToolSchemas['create-calendar'].safeParse({ summary: 'A' }).success).toBe(true);
    });
  });
});
