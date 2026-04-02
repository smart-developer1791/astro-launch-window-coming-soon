type CountdownKey = 'days' | 'hours' | 'minutes' | 'seconds';
type LaunchWindowPhase = 'Scheduled' | 'Opening soon' | 'Launch window' | 'Released';

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const roots = document.querySelectorAll<HTMLElement>('[data-launch-root]');

const pad = (value: number, digits: number): string => String(value).padStart(digits, '0');

const buildParts = (diff: number): CountdownParts => {
  const totalSeconds = Math.max(0, Math.floor(diff / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: pad(days, 3),
    hours: pad(hours, 2),
    minutes: pad(minutes, 2),
    seconds: pad(seconds, 2)
  };
};

const formatUtc = (date: Date): string => {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC'
  });

  return `${formatter.format(date).replace(',', '')} UTC`;
};

roots.forEach((root) => {
  if (root.dataset.bound === 'true') return;
  root.dataset.bound = 'true';

  const launchStart = Date.parse(root.dataset.target || '');
  const origin = Date.parse(root.dataset.origin || '');
  const previewDuration = Number(root.dataset.duration || launchStart - origin || 1000);
  const windowMs = Number(root.dataset.windowMs || 0);
  const openingSoonHours = Number(root.dataset.openingSoonHours || 24);
  const loopParam = root.dataset.loopParam || 'loop';
  const speedParam = root.dataset.speedParam || 'speed';

  if (!Number.isFinite(launchStart) || !Number.isFinite(origin) || !Number.isFinite(windowMs)) return;

  const params = new URLSearchParams(window.location.search);
  const loopEnabled = params.get(loopParam) === '1';
  const parsedSpeed = Number(params.get(speedParam) || '1');
  const speed = Number.isFinite(parsedSpeed) && parsedSpeed > 0 ? parsedSpeed : 1;
  const realStart = Date.now();
  const virtualStart = realStart;

  const unitNodes = {
    days: root.querySelector<HTMLElement>('[data-unit-value="days"]'),
    hours: root.querySelector<HTMLElement>('[data-unit-value="hours"]'),
    minutes: root.querySelector<HTMLElement>('[data-unit-value="minutes"]'),
    seconds: root.querySelector<HTMLElement>('[data-unit-value="seconds"]')
  };

  const phaseNode = root.querySelector<HTMLElement>('[data-phase-label]');
  const windowCopyNode = root.querySelector<HTMLElement>('[data-window-copy]');
  const countdownLabelNode = root.querySelector<HTMLElement>('[data-countdown-label]');
  const thresholdNode = root.querySelector<HTMLElement>('[data-threshold-label]');
  const timezoneNode = root.querySelector<HTMLElement>('[data-viewer-timezone]');
  const meterStatusNode = root.querySelector<HTMLElement>('[data-meter-status]');
  const meterFillNode = root.querySelector<HTMLElement>('[data-meter-fill]');
  const meterMarkerNode = root.querySelector<HTMLElement>('[data-meter-marker]');
  const localStartNode = root.querySelector<HTMLElement>('[data-local-start]');
  const localEndNode = root.querySelector<HTMLElement>('[data-local-end]');
  const utcStartNode = root.querySelector<HTMLElement>('[data-utc-start]');
  const utcEndNode = root.querySelector<HTMLElement>('[data-utc-end]');
  const copyButton = root.querySelector<HTMLButtonElement>('[data-copy-button]');
  const copyStatusNode = root.querySelector<HTMLElement>('[data-copy-status]');

  const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const localFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: userTimeZone
  });

  if (timezoneNode) {
    timezoneNode.textContent = `Viewer timezone: ${userTimeZone}`;
  }

  const getNow = (): number => {
    if (!loopEnabled) return Date.now();
    return virtualStart + (Date.now() - realStart) * speed;
  };

  const resolveWindowBounds = (now: number): { start: number; end: number } => {
    const initialEnd = launchStart + windowMs;
    if (!loopEnabled || now <= initialEnd) {
      return { start: launchStart, end: initialEnd };
    }

    const elapsed = now - initialEnd;
    const jumps = Math.floor(elapsed / previewDuration) + 1;
    const start = launchStart + jumps * previewDuration;
    return { start, end: start + windowMs };
  };

  const resolvePhase = (now: number, start: number, end: number): LaunchWindowPhase => {
    if (now >= end) return 'Released';
    if (now >= start) return 'Launch window';
    if (now >= start - openingSoonHours * 60 * 60 * 1000) return 'Opening soon';
    return 'Scheduled';
  };

  const resolveThresholdText = (phase: LaunchWindowPhase): string => {
    switch (phase) {
      case 'Opening soon':
        return 'Opening soon threshold reached';
      case 'Launch window':
        return 'Window is open and counting down to close';
      case 'Released':
        return 'Launch window has closed';
      default:
        return 'Waiting for the opening soon threshold';
    }
  };

  const resolveCountdownLabel = (phase: LaunchWindowPhase): string => {
    switch (phase) {
      case 'Launch window':
        return 'Window closes in';
      case 'Released':
        return 'Window closed';
      default:
        return 'Window opens in';
    }
  };

  const resolveMeterStatus = (phase: LaunchWindowPhase): string => {
    switch (phase) {
      case 'Launch window':
        return 'Live';
      case 'Released':
        return 'Closed';
      default:
        return 'Prelaunch';
    }
  };

  const resolveMeterPercent = (phase: LaunchWindowPhase, now: number, start: number, end: number): number => {
    if (phase === 'Released') return 100;
    if (phase === 'Launch window') {
      return 50 + ((now - start) / windowMs) * 50;
    }

    const total = start - origin;
    if (total <= 0) return 0;
    return Math.max(0, Math.min(50, ((now - origin) / total) * 50));
  };

  const paintUnits = (parts: CountdownParts): void => {
    (Object.keys(unitNodes) as CountdownKey[]).forEach((key) => {
      const node = unitNodes[key];
      if (node) node.textContent = parts[key];
    });
  };

  const syncWindowText = (start: number, end: number): void => {
    if (localStartNode) localStartNode.textContent = localFormatter.format(new Date(start));
    if (localEndNode) localEndNode.textContent = localFormatter.format(new Date(end));
    if (utcStartNode) utcStartNode.textContent = formatUtc(new Date(start));
    if (utcEndNode) utcEndNode.textContent = formatUtc(new Date(end));
  };

  let copyResetId = 0;
  let lastDetails = '';

  const tick = (): void => {
    const now = getNow();
    const { start, end } = resolveWindowBounds(now);
    const phase = resolvePhase(now, start, end);
    const countdownTarget = phase === 'Launch window' ? end : start;
    const diff = countdownTarget - now;
    const meterPercent = resolveMeterPercent(phase, now, start, end);
    const countdownLabel = resolveCountdownLabel(phase);

    syncWindowText(start, end);
    paintUnits(buildParts(phase === 'Released' && !loopEnabled ? 0 : diff));

    if (phaseNode) phaseNode.textContent = phase;
    if (windowCopyNode) windowCopyNode.textContent = countdownLabel;
    if (countdownLabelNode) countdownLabelNode.textContent = countdownLabel;
    if (thresholdNode) thresholdNode.textContent = resolveThresholdText(phase);
    if (meterStatusNode) meterStatusNode.textContent = resolveMeterStatus(phase);
    if (meterFillNode) meterFillNode.style.width = `${Math.max(0, Math.min(100, meterPercent))}%`;
    if (meterMarkerNode) meterMarkerNode.style.left = `calc(${Math.max(0, Math.min(100, meterPercent))}% - 0.625rem)`;

    lastDetails = [
      `Windowline launch window`,
      `State: ${phase}`,
      `Window opens (UTC): ${formatUtc(new Date(start))}`,
      `Window closes (UTC): ${formatUtc(new Date(end))}`,
      `Window opens (${userTimeZone}): ${localFormatter.format(new Date(start))}`,
      `Window closes (${userTimeZone}): ${localFormatter.format(new Date(end))}`,
      `Calendar: ${window.location.origin}/release.ics`
    ].join('\n');
  };

  const handleCopy = async (): Promise<void> => {
    if (!copyStatusNode || !copyButton) return;

    try {
      await navigator.clipboard.writeText(lastDetails);
      copyStatusNode.textContent = 'Launch window details copied.';
      copyButton.textContent = 'Copied';
    } catch {
      copyStatusNode.textContent = 'Clipboard access failed. Copy is available in supported browsers.';
      copyButton.textContent = 'Copy failed';
    }

    window.clearTimeout(copyResetId);
    copyResetId = window.setTimeout(() => {
      if (copyStatusNode) copyStatusNode.textContent = 'Ready to copy the launch window details.';
      if (copyButton) copyButton.textContent = 'Copy launch details';
    }, 1800);
  };

  copyButton?.addEventListener('click', () => {
    void handleCopy();
  });

  tick();

  const intervalId = window.setInterval(() => {
    tick();

    if (!loopEnabled) {
      const now = Date.now();
      const end = launchStart + windowMs;
      if (now >= end) {
        window.clearInterval(intervalId);
      }
    }
  }, 1000);
});
