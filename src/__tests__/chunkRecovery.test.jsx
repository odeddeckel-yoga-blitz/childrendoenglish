// 12-22: Vercel answers a missing /assets/ file with "404, immutable, one year", so a chunk that was missing during a
// deploy stayed missing after the automatic reload. The boundary now asks for the file again past the HTTP cache first.
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ErrorBoundary from '../components/ErrorBoundary';

vi.mock('../utils/sentry', () => ({ captureException: vi.fn() }));

const ORIGIN = 'https://childrendoenglish.com';
const CHUNK = `${ORIGIN}/assets/ResultScreen-abc.js`, DEP = `${ORIGIN}/assets/QuizOptionGrid-def.js`, OTHER = `${ORIGIN}/assets/vendor-ghi.js`;
const CHROME = `Failed to fetch dynamically imported module: ${CHUNK}`;
const Boom = ({ message }) => { throw new TypeError(message); };
const order = [];
let store, cached404, reload;

describe('stale chunk recovery', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    order.length = 0; store = {}; cached404 = new Set();
    reload = vi.fn(() => order.push('reload'));
    vi.stubGlobal('location', { origin: ORIGIN, href: ORIGIN + '/app', pathname: '/app', reload });
    vi.stubGlobal('sessionStorage', { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } });
    vi.stubGlobal('fetch', vi.fn((url, opts) => { order.push(`${opts?.cache || 'default'} ${url}`); return Promise.resolve({ ok: opts?.cache === 'reload' || !cached404.has(url) }); }));
    document.head.innerHTML = `<link rel="modulepreload" href="${DEP}"><link rel="modulepreload" href="${OTHER}"><link rel="preload" as="image" href="${ORIGIN}/images/cat.webp">`;
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); document.head.innerHTML = ''; });

  it('refetches the failed file past the cache, then reloads once; no error card meanwhile', async () => {
    render(<ErrorBoundary><Boom message={CHROME} /></ErrorBoundary>);
    expect(screen.queryByText('Something went wrong')).toBeNull();
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(order).toContain(`reload ${CHUNK}`);
    expect(order.at(-1)).toBe('reload');
  });

  it('Safari names no file, and the bad file can be an import of the chunk: preloaded files with a stored 404 are refetched', async () => {
    cached404.add(DEP);
    render(<ErrorBoundary><Boom message="Importing a module script failed." /></ErrorBoundary>);
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(order.filter((x) => x.startsWith('reload http'))).toEqual([`reload ${DEP}`]); // the good one stays cached
  });

  it('a network that hangs does not block the reload', async () => {
    vi.useFakeTimers();
    fetch.mockImplementation(() => new Promise(() => {}));
    render(<ErrorBoundary><Boom message={CHROME} /></ErrorBoundary>);
    await vi.advanceTimersByTimeAsync(4000);
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('no loop: the second failure in a tab shows the card, repairs the cache and does not reload', async () => {
    store['cde-chunk-reload'] = '1';
    render(<ErrorBoundary><Boom message={CHROME} /></ErrorBoundary>);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 20));
    expect(order).toContain(`reload ${CHUNK}`);
    expect(reload).not.toHaveBeenCalled();
  });

  it('no loop when session storage is blocked: the card, not a reload every time', async () => {
    vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
    render(<ErrorBoundary><Boom message={CHROME} /></ErrorBoundary>);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 20));
    expect(reload).not.toHaveBeenCalled();
  });

  it('any other error: the card, no fetch, no reload', async () => {
    render(<ErrorBoundary><Boom message="Test error" /></ErrorBoundary>);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 20));
    expect(order).toEqual([]);
  });
});
