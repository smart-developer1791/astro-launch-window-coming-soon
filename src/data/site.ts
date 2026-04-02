export interface NavItem {
  label: string;
  href: string;
}

const launchDate = '2026-08-27T15:00:00Z';
const countdownOrigin = '2026-03-30T12:00:00Z';
const launchWindowMinutes = 45;

export const site = {
  name: 'Windowline',
  legalName: 'Windowline Launch Window Preview',
  url: 'https://windowline.example',
  email: 'launch@windowline.example',
  description:
    'Windowline is an Astro coming-soon page built around a practical launch window, a truthful countdown, local timezone conversion, a calendar export, and copyable release details.',
  socialImage: '/og-windowline.svg',
  launchDate,
  countdownOrigin,
  launchWindowMinutes,
  launchDisplay: '27 Aug 2026, 15:00 UTC',
  launchWindowCloseDisplay: '27 Aug 2026, 15:45 UTC',
  timezoneLabel: 'UTC',
  loopParam: 'loop',
  speedParam: 'speed',
  calendarSummary: 'Windowline launch window',
  calendarDescription:
    'Practical launch window with truthful timing, local conversion, and a ready calendar import.',
  heroEyebrow: 'Launch window',
  heroTitle: 'Track the exact release window, not just the countdown.',
  heroCopy:
    'Windowline turns a holding page into a useful release surface with a live launch state, local time conversion, calendar export, and copy-ready launch details for teammates and stakeholders.',
  heroNote:
    'Production stops when the launch window closes. For local QA, append ?loop=1 or use ?loop=1&speed=120 to preview faster time safely.',
  primaryCta: {
    label: 'Add to calendar',
    href: '/release.ics'
  },
  secondaryCta: {
    label: 'Open status feed',
    href: '/launch-status.json'
  },
  tertiaryCta: {
    label: 'Request launch note',
    href: 'mailto:launch@windowline.example?subject=Windowline%20launch%20note'
  },
  nav: [
    { label: 'Window', href: '#window' },
    { label: 'Footer', href: '#footer' }
  ] satisfies NavItem[],
  footerItems: [
    { label: 'Window opens', value: '27 Aug 2026' },
    { label: 'Duration', value: '45 min' },
    { label: 'Calendar', value: '/release.ics' }
  ],
  phaseThresholdsHours: {
    openingSoon: 24
  }
} as const;

export const launchWindowMs = launchWindowMinutes * 60 * 1000;
export const countdownDurationMs =
  new Date(site.launchDate).getTime() - new Date(site.countdownOrigin).getTime();

export type LaunchWindowPhase = 'Scheduled' | 'Opening soon' | 'Launch window' | 'Released';

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}
