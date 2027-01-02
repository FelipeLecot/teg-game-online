/**
 * Google Analytics 4. Nothing loads from Google until the visitor allows it.
 *
 * Callers pass clean paths: no IDs, names, tokens or query strings. The path is also
 * the page title, because real titles can contain private names.
 */
type Choice = 'granted' | 'denied';

export interface ConsentText {
  question: string;
  allow: string;
  decline: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const STORAGE_KEY = 'analytics-consent';

let measurementId = '';
let choice: Choice | null = null;
let currentPath = '';
let sentPath = '';
let loaded = false;

function readChoice(): Choice | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'granted' || stored === 'denied' ? stored : null;
  } catch {
    return null;
  }
}

/** The external site that sent the visitor, without its path. Sign-in at Google is not a source. */
function referrer(): string {
  try {
    const { origin } = new URL(document.referrer);
    return origin === location.origin || origin === 'https://accounts.google.com' ? '' : `${origin}/`;
  } catch {
    return '';
  }
}

function page() {
  return {
    page_location: `${location.origin}${currentPath}`,
    page_title: currentPath,
    page_referrer: referrer(),
  };
}

function load() {
  if (loaded) return;
  loaded = true;
  const dataLayer = (window.dataLayer ??= []);
  window.gtag = function () {
    // gtag.js ignores real arrays. It needs the `arguments` object.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  const settings = {
    send_page_view: false,
    cookie_domain: 'none',
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  };
  // This must come before `js`. Google's script can start with its default settings at
  // that point, and then it sends the full URL and the real title.
  window.gtag('set', { ...settings, ...page() });
  window.gtag('js', new Date());
  window.gtag('config', measurementId, settings);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
}

function setDisabled(disabled: boolean) {
  (window as unknown as Record<string, boolean>)[`ga-disable-${measurementId}`] = disabled;
}

function sendPage() {
  if (!measurementId || choice !== 'granted' || !currentPath || currentPath === sentPath) return;
  load();
  sentPath = currentPath;
  window.gtag?.('set', page());
  window.gtag?.('event', 'page_view', page());
}

function choose(next: Choice) {
  choice = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  setDisabled(next === 'denied');
  if (next === 'granted') {
    sendPage();
    return;
  }
  sentPath = '';
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]?.trim();
    if (name === '_ga' || name?.startsWith('_ga_')) document.cookie = `${name}=; Max-Age=0; path=/`;
  }
}

/** Asks for the choice. Also used to change it later. */
export function openConsent(text: ConsentText) {
  document.querySelector('.consent')?.remove();
  const banner = document.createElement('section');
  banner.className = 'consent';
  banner.setAttribute('aria-label', text.question);
  const question = document.createElement('p');
  question.textContent = text.question;
  banner.append(question);
  for (const [label, value] of [
    [text.decline, 'denied'],
    [text.allow, 'granted'],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      banner.remove();
      choose(value);
    });
    banner.append(button);
  }
  document.body.append(banner);
}

/** Turns analytics on for this deployment. Without a valid ID, nothing happens. */
export function startAnalytics(id: string | null | undefined, text: ConsentText) {
  if (measurementId || !id || !/^G-[A-Z0-9]+$/.test(id)) return;
  measurementId = id;
  choice = readChoice();
  if (choice === null) openConsent(text);
  else sendPage();
}

export function trackPage(path: string) {
  currentPath = path;
  sendPage();
}
