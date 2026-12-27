import '@testing-library/jest-dom';
import * as matchers from 'vitest-axe/matchers';
expect.extend(matchers);

// A timer still open when a test file ends fires after its page is gone ("window is not defined", CI 12-25: the 3 s wait for
// voices in utils/sound.js) and turns a green run red. Every file clears its own at the end.
const openTimers = new Set();
const realSetTimeout = globalThis.setTimeout, realClearTimeout = globalThis.clearTimeout; // a file may leave a fake clock behind
globalThis.setTimeout = Object.assign((...args) => { const id = realSetTimeout(...args); openTimers.add(id); return id; },
  { [Symbol.for('nodejs.util.promisify.custom')]: realSetTimeout[Symbol.for('nodejs.util.promisify.custom')] });
afterAll(() => { openTimers.forEach((id) => realClearTimeout(id)); openTimers.clear(); });

// Mock localStorage for tests that need it
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (index) => Object.keys(store)[index] ?? null,
  };
})();
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });

// Mock speechSynthesis for TTS
globalThis.speechSynthesis = {
  speak: vi.fn(),
  cancel: vi.fn(),
  getVoices: () => [],
  speaking: false,
  pending: false,
  paused: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

globalThis.SpeechSynthesisUtterance = vi.fn();

// Mock Notification API
globalThis.Notification = {
  permission: 'default',
  requestPermission: vi.fn().mockResolvedValue('default'),
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
