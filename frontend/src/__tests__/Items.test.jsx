import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Items from '../pages/Items';
import { DataProvider } from '../state/DataContext';

beforeEach(() => {
  jest.resetAllMocks();
  global.fetch = jest.fn();
});

afterEach(() => {
  cleanup();
});

function mockItemsResponse({ items = [], total = items.length, page = 1, limit = 20, hasMore = false } = {}) {
  return {
    ok: true,
    json: async () => ({ items, total, page, limit, hasMore }),
  };
}

test('renders skeleton then list after fetch resolves', async () => {
  const items = [ { id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' } ];
  fetch.mockResolvedValueOnce(mockItemsResponse({ items, total: 2 }));

  render(
    <MemoryRouter>
      <DataProvider>
        <Items />
      </DataProvider>
    </MemoryRouter>
  );

  // Shows skeleton while loading
  expect(screen.getByText(/loading items/i)).toBeInTheDocument();

  // Eventually renders list items
  expect(await screen.findByText('Alpha')).toBeInTheDocument();
  expect(screen.getByText('Beta')).toBeInTheDocument();
});

test('search input triggers fetch with q param and resets page', async () => {
  // First load
  fetch.mockResolvedValueOnce(mockItemsResponse({ items: [], total: 0 }));
  render(
    <MemoryRouter>
      <DataProvider>
        <Items />
      </DataProvider>
    </MemoryRouter>
  );
  await waitFor(() => expect(fetch).toHaveBeenCalled());

  // Next fetch after typing
  fetch.mockResolvedValueOnce(mockItemsResponse({ items: [ { id: 3, name: 'Alphabet' } ], total: 1 }));
  const input = await screen.findByLabelText(/search items/i);
  fireEvent.change(input, { target: { value: 'alp' } });

  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const url = new URL(fetch.mock.calls[1][0]);
  expect(url.pathname).toMatch(/\/api\/items$/);
  expect(url.searchParams.get('q')).toBe('alp');
  expect(url.searchParams.get('page')).toBe('1');
});

test('aborts in-flight request on unmount and ignores AbortError', async () => {
  // Create a fetch that rejects with AbortError later
  const abortErr = new DOMException('Aborted', 'AbortError');
  let rejectFn;
  fetch.mockImplementation(() => new Promise((_, reject) => { rejectFn = reject; }));

  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const { unmount } = render(
    <MemoryRouter>
      <DataProvider>
        <Items />
      </DataProvider>
    </MemoryRouter>
  );

  // Unmount triggers AbortController.abort in Items
  unmount();
  // Simulate the fetch rejecting with AbortError after unmount
  rejectFn(abortErr);

  // Ensure we did not log an error for AbortError
  await waitFor(() => expect(spy).not.toHaveBeenCalled());
  spy.mockRestore();
});
