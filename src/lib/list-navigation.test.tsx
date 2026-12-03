import '@testing-library/jest-dom/vitest';
import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { A, Route, Router } from '@solidjs/router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Lists from '../routes/(root)/lists/[...lists]';
import List from '../routes/(root)/lists/[id]';

const lists = [
  {
    listsId: 1,
    label: 'North stations',
    description: 'North',
    locationsCount: 1,
  },
  {
    listsId: 2,
    label: 'South stations',
    description: 'South',
    locationsCount: 1,
  },
];

vi.mock('@solidjs/start', () => ({ clientOnly: () => () => null }));
vi.mock('~/stores', () => ({ useStore: () => [{}, {}] }));
vi.mock('~/auth/user', () => ({
  getLoggedInUser: async () => ({ usersId: 1 }),
}));
vi.mock('~/auth/session', () => ({
  getSessionUser: async () => ({ usersId: 1 }),
}));
vi.mock('~/db/lists', () => ({
  getUserLists: async () => lists,
  getList: async (id: number) => lists.find((list) => list.listsId === id),
  listLocations: async (id: number) => [id],
}));
vi.mock('~/components/Modals/NewListModal', () => ({
  NewListModal: () => null,
}));
vi.mock('~/components/Modals/DeleteListModal', () => ({
  DeleteListModal: () => null,
}));
vi.mock('~/components/Modals/EditListModal', () => ({
  EditListModal: () => null,
}));
vi.mock('~/components/Modals/DeleteLocationModal', () => ({
  DeleteLocationModal: () => null,
}));
vi.mock('~/components/TabView', () => ({
  TabView: (props: { locations: number[] }) => (
    <p>Locations for {props.locations[0]}</p>
  ),
}));

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('opens a different list after using the browser Back button', async () => {
  window.history.replaceState({}, '', '/lists');
  const screen = render(() => (
    <Router>
      <Route path="/lists/:id" component={List} />
      <Route path="/lists/*lists" component={Lists} />
    </Router>
  ));

  fireEvent.click(await screen.findByRole('link', { name: /North stations/ }));
  await screen.findByRole('heading', { level: 1, name: 'North stations' });
  window.history.back();
  await screen.findByRole('heading', { level: 1, name: 'My lists' });

  fireEvent.click(await screen.findByRole('link', { name: /South stations/ }));
  await waitFor(() => expect(window.location.pathname).toBe('/lists/2'));
  expect(
    await screen.findByRole('heading', { level: 1, name: 'South stations' })
  ).toBeVisible();
  expect(await screen.findByText('Locations for 2')).toBeVisible();
});

test('reloads the list data when browser history changes the ID on the same route', async () => {
  window.history.replaceState({}, '', '/lists/1');
  const screen = render(() => (
    <Router
      root={(props) => (
        <>
          <A href="/lists/2">Open second list</A>
          {props.children}
        </>
      )}
    >
      <Route path="/lists/:id" component={List} />
    </Router>
  ));

  await screen.findByRole('heading', { level: 1, name: 'North stations' });
  fireEvent.click(screen.getByRole('link', { name: 'Open second list' }));
  await waitFor(() => expect(window.location.pathname).toBe('/lists/2'));
  expect(
    await screen.findByRole('heading', { level: 1, name: 'South stations' })
  ).toBeVisible();
  expect(await screen.findByText('Locations for 2')).toBeVisible();

  window.history.back();
  expect(
    await screen.findByRole('heading', { level: 1, name: 'North stations' })
  ).toBeVisible();
  expect(await screen.findByText('Locations for 1')).toBeVisible();
  window.history.forward();
  expect(
    await screen.findByRole('heading', { level: 1, name: 'South stations' })
  ).toBeVisible();
  expect(await screen.findByText('Locations for 2')).toBeVisible();
});
