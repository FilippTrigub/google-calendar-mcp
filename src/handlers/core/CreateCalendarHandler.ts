import { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { OAuth2Client } from "google-auth-library";
import { calendar_v3 } from "googleapis";
import { BaseToolHandler } from "./BaseToolHandler.js";
import { CreateCalendarInput } from "../../tools/registry.js";
import { CreateCalendarResponse } from "../../types/structured-responses.js";
import { createStructuredResponse } from "../../utils/response-builder.js";

export class CreateCalendarHandler extends BaseToolHandler {
    async runTool(args: any, accounts: Map<string, OAuth2Client>): Promise<CallToolResult> {
        const validArgs = args as CreateCalendarInput;

        // A new calendar has no calendarId to auto-select an account from,
        // so require an explicit account when several are connected.
        const oauth2Client = this.getClientForAccount(validArgs.account, accounts);
        const accountId = validArgs.account?.toLowerCase() ?? accounts.keys().next().value!;

        const created = await this.createCalendar(oauth2Client, validArgs);

        // Name-based lookups go through the cached calendar list; refresh it
        // so the new calendar can be addressed by name right away.
        this.calendarRegistry.clearCache();

        const response: CreateCalendarResponse = {
            calendarId: created.id ?? '',
            summary: created.summary ?? validArgs.summary,
            ...(created.description ? { description: created.description } : {}),
            ...(created.timeZone ? { timeZone: created.timeZone } : {}),
            ...(created.location ? { location: created.location } : {}),
            accountId,
        };

        return createStructuredResponse(response);
    }

    private async createCalendar(
        client: OAuth2Client,
        args: CreateCalendarInput
    ): Promise<calendar_v3.Schema$Calendar> {
        const requestBody: calendar_v3.Schema$Calendar = {
            summary: args.summary,
            ...(args.description ? { description: args.description } : {}),
            ...(args.timeZone ? { timeZone: args.timeZone } : {}),
            ...(args.location ? { location: args.location } : {}),
        };

        try {
            const calendar = this.getCalendar(client);
            const response = await calendar.calendars.insert({ requestBody });
            return response.data;
        } catch (error) {
            throw this.handleGoogleApiError(error);
        }
    }
}
