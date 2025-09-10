import React, { useEffect } from 'react';
import { render, waitFor } from '@testing-library/react';
import { DataProvider, useData } from '../state/DataContext';

beforeEach(() => {
  jest.resetAllMocks();
  global.fetch = jest.fn();
});

function TestConsumer() {
  const { fetchItems } = useData();
  useEffect(() => {
    fetchItems({ q: 'abc', page: 2, limit: 5 });
  }, [fetchItems]);
  return null;
}

test('fetchItems builds URL with q, page, limit', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ items: [], total: 0, page: 2, limit: 5, hasMore: false }) });
  render(
    <DataProvider>
      <TestConsumer />
    </DataProvider>
  );

  await waitFor(() => expect(fetch).toHaveBeenCalled());
  const url = new URL(fetch.mock.calls[0][0]);
  expect(url.pathname).toMatch(/\/api\/items$/);
  expect(url.searchParams.get('q')).toBe('abc');
  expect(url.searchParams.get('page')).toBe('2');
  expect(url.searchParams.get('limit')).toBe('5');
});

