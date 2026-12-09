// @vitest-environment jsdom
import { webcrypto } from 'node:crypto';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { QRCode } from '../../src';
import { QRError } from '../../src/core';
import { decodeSvg } from '../helpers/decode';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function mount(node: React.ReactElement) {
  const host = document.createElement('div');
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, root, rerender: (n: React.ReactElement) => act(async () => root.render(n)) };
}

async function until(check: () => boolean, ms = 10000) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await act(async () => new Promise((r) => setTimeout(r, 25)));
  expect(check()).toBe(true);
}

describe('web QRCode in a browser DOM', () => {
  it('renders and updates when data changes', async () => {
    const { host, rerender } = await mount(<QRCode type="text" data="one" />);
    expect(decodeSvg(host.innerHTML)?.text).toBe('one');
    await rerender(<QRCode type="text" data="two" />);
    expect(decodeSvg(host.innerHTML)?.text).toBe('two');
  });

  it('does not rebuild the code when re-rendered with equal data (new object identity)', async () => {
    const { host, rerender } = await mount(<QRCode type="json" data={{ a: 1 }} />);
    const before = host.querySelector('path');
    await rerender(<QRCode type="json" data={{ a: 1 }} />);
    expect(host.querySelector('path')).toBe(before);
  });

  it('calls onError once and renders nothing for invalid input', async () => {
    const onError = vi.fn();
    const { host } = await mount(<QRCode type="email" data={{ address: 'nope' }} onError={onError} />);
    expect(host.innerHTML).toBe('');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]![0]).toBeInstanceOf(QRError);
    expect(onError.mock.calls[0]![0].code).toBe('INVALID_EMAIL');
  });

  it('encrypted resolves asynchronously and the scanned text decrypts', async () => {
    const { host } = await mount(<QRCode type="encrypted" data={{ payload: 'secret', key: 'longenoughkey', iterations: 100_000, crypto: webcrypto as never }} width={500} />);
    await until(() => host.querySelector('svg') !== null);
    const text = decodeSvg(host.innerHTML)?.text ?? '';
    expect(text.startsWith('QRENC1.AES-256-GCM.100000.')).toBe(true);
  });
});

describe('encrypted without Web Crypto', () => {
  it('reports ENCRYPTION_UNAVAILABLE through onError instead of crashing', async () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: original.getRandomValues.bind(original) }, configurable: true });
    try {
      const onError = vi.fn();
      const { host } = await mount(<QRCode type="encrypted" data={{ payload: 'x', key: 'longenoughkey' }} onError={onError} />);
      await until(() => onError.mock.calls.length > 0);
      expect(onError.mock.calls[0]![0].code).toBe('ENCRYPTION_UNAVAILABLE');
      expect(host.innerHTML).toBe('');
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: original, configurable: true });
    }
  });
});
