import type { APIRoute } from 'astro';
import { absoluteUrl, site } from '../data/site';

const formatIcsDate = (value: Date): string =>
  value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

const escapeIcsText = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');

// RFC 5545 section 3.1 folds content lines longer than 75 octets.
// For our mostly ASCII launch copy, that is effectively ~75 characters.
const foldContentLine = (line: string): string => {
  const encoder = new TextEncoder();
  const segments: string[] = [];
  let current = '';

  for (const char of line) {
    const next = current + char;
    if (encoder.encode(next).length > 75) {
      segments.push(current);
      current = ` ${char}`;
      continue;
    }

    current = next;
  }

  if (current) segments.push(current);

  return segments.join('\r\n');
};

export const GET: APIRoute = () => {
  const start = new Date(site.launchDate);
  const end = new Date(start.getTime() + site.launchWindowMinutes * 60 * 1000);
  const now = new Date();

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Windowline//Launch Window//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:windowline-launch-window@windowline.example`,
    `DTSTAMP:${formatIcsDate(now)}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(site.calendarSummary)}`,
    `DESCRIPTION:${escapeIcsText(site.calendarDescription)}`,
    `URL:${escapeIcsText(absoluteUrl('/'))}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  const payload = `${lines.map(foldContentLine).join('\r\n')}\r\n`;

  return new Response(payload, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="windowline-release.ics"'
    }
  });
};
