import type { APIRoute } from 'astro';
import { site } from '../data/site';

export const GET: APIRoute = () =>
  Response.json({
    name: site.name,
    launchDate: site.launchDate,
    launchDisplay: site.launchDisplay,
    launchWindowCloseDisplay: site.launchWindowCloseDisplay,
    timezone: site.timezoneLabel,
    loopParam: site.loopParam,
    speedParam: site.speedParam,
    status: 'scheduled',
    features: ['release-ics', 'copy-launch-details', 'local-timezone-conversion'],
    description: site.description
  });
