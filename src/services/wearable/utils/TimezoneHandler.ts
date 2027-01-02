import { WearableError } from '../WearableErrorHandler';

export class TimezoneHandler {
  static toUtcISO(input: string | number | Date): string {
    const date = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(date.getTime())) {
      throw new WearableError('INVALID_TIME_RANGE', `Invalid timestamp: "${String(input)}".`);
    }
    return date.toISOString();
  }

  static validateRange(startISO: string, endISO: string): { startUtc: string; endUtc: string } {
    const startUtc = TimezoneHandler.toUtcISO(startISO);
    const endUtc = TimezoneHandler.toUtcISO(endISO);
    if (Date.parse(endUtc) < Date.parse(startUtc)) {
      throw new WearableError(
        'INVALID_TIME_RANGE',
        `End time (${endUtc}) cannot be earlier than start time (${startUtc}).`
      );
    }
    return { startUtc, endUtc };
  }

  /**
   * Projects a UTC/ISO timestamp onto a local YYYY-MM-DD day key using
   * either the specified IANA timezone (e.g., Asia/Jakarta) or system timezone.
   */
  static toLocalDateKey(isoTimestamp: string, timeZone?: string): string {
    const date = new Date(isoTimestamp);
    if (Number.isNaN(date.getTime())) {
      throw new WearableError('INVALID_TIME_RANGE', `Invalid timestamp: "${isoTimestamp}".`);
    }
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  }

  static getLocalTimeZone(): string {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }
}
