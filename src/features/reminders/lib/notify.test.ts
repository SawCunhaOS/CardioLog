import { afterEach, describe, expect, it, vi } from 'vitest';
import { notify } from './notify';

const illegal = vi.fn(function () { throw new TypeError('Illegal constructor'); });

afterEach(() => { vi.unstubAllGlobals(); illegal.mockClear(); });

describe('notify', () => {
  const opts = { body: 'Hora do remédio', icon: './icon.svg', tag: 'x' };

  it('usa o service worker quando há registro (Android)', async () => {
    const showNotification = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: () => Promise.resolve({ showNotification }) } });
    vi.stubGlobal('Notification', illegal);
    await notify('Cuidado Todo Dia', opts);
    expect(showNotification).toHaveBeenCalledWith('Cuidado Todo Dia', opts);
    expect(illegal).not.toHaveBeenCalled();
  });

  it('sem service worker usa o construtor e não lança se ele recusar', async () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('Notification', illegal);
    await expect(notify('Cuidado Todo Dia', opts)).resolves.toBeUndefined();
    expect(illegal).toHaveBeenCalledTimes(1);
  });
});
