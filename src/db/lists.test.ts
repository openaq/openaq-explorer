import { beforeEach, describe, expect, test, vi } from 'vitest';

const { deleteListRequest, redirect } = vi.hoisted(() => ({
  deleteListRequest: vi.fn(async () => ({ ok: true })),
  redirect: vi.fn((url: string, init?: { revalidate?: string | string[] }) => {
    throw Object.assign(new Error('redirect'), { url, init });
  }),
}));

vi.mock('@solidjs/router', () => ({
  action: (fn: (...args: unknown[]) => unknown) => fn,
  query: (fn: (...args: unknown[]) => unknown, name: string) => {
    const cached = (...args: unknown[]) => fn(...args);
    return Object.assign(cached, {
      key: name,
      keyFor: (...args: unknown[]) => `${name}${JSON.stringify(args)}`,
    });
  },
  redirect,
}));

vi.mock('~/auth/session', () => ({
  getSessionUser: vi.fn(async () => ({ usersId: 7 })),
}));

vi.mock('~/client/backend', () => ({
  db: {
    deleteList: deleteListRequest,
  },
}));

import { deleteList } from './lists';

describe('deleteList', () => {
  beforeEach(() => {
    redirect.mockClear();
    deleteListRequest.mockReset();
    deleteListRequest.mockResolvedValue({ ok: true });
  });

  test('revalidates the lists query after a successful delete', async () => {
    const formData = new FormData();
    formData.set('lists-id', '4');

    await expect(deleteList(formData)).rejects.toMatchObject({
      url: '/lists',
      init: { revalidate: 'get-user-lists' },
    });
    expect(deleteListRequest).toHaveBeenCalledWith(4);
  });

  test('does not revalidate the lists query when delete fails', async () => {
    deleteListRequest.mockRejectedValueOnce(new Error('database unavailable'));
    const formData = new FormData();
    formData.set('lists-id', '4');

    await expect(deleteList(formData)).resolves.toBeInstanceOf(Error);
    expect(redirect).not.toHaveBeenCalled();
  });
});
