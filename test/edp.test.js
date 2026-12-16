import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EdpAuthError, EdpClient } from '../src/edp.js';

// A fake portal: routes → JSON body or { status }. Records every call.
function fakePortal(routes) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const path = new URL(url).pathname.replace('/webapi/', '');
    calls.push({ path, init, search: new URL(url).search });
    const route = routes[path] ?? { status: 404 };
    const status = route.status ?? 200;
    return {
      ok: status < 400,
      status,
      headers: { getSetCookie: () => route.cookies ?? [] },
      text: async () => JSON.stringify(route.body ?? {}),
    };
  };
  return { fetchImpl, calls };
}

const okRoutes = {
  'Acces/generateToken': { body: { token: 'tmp' }, cookies: ['sid=abc; Path=/; HttpOnly'] },
  'Utilisateur/authentification': { body: { tokenAuthentique: 'real' } },
  'Abonnement/contrats': { body: { resultats: [{ numeroContrat: '123' }], nbTotalResultats: 1 } },
  'TableauDeBord/derniereConsommationFacturee/123': {
    body: { valeurIndex: 4567, dateReleve: '2026-12-01' },
  },
};

test('login chains the temporary token, the credentials and the session cookie', async () => {
  const { fetchImpl, calls } = fakePortal(okRoutes);
  const client = new EdpClient({ fetchImpl });
  await client.login('a@b.fr', 'secret');
  assert.equal(client.token, 'real');
  assert.deepEqual(JSON.parse(calls[1].init.body), { identifiant: 'a@b.fr', motDePasse: 'secret' });
  assert.equal(calls[1].init.headers.Token, 'tmp');
  assert.equal(calls[1].init.headers.Cookie, 'sid=abc');
});

test('a refused login is an EdpAuthError', async () => {
  const { fetchImpl } = fakePortal({
    ...okRoutes,
    'Utilisateur/authentification': { status: 401 },
  });
  await assert.rejects(new EdpClient({ fetchImpl }).login('a@b.fr', 'bad'), EdpAuthError);
  const bad400 = fakePortal({ ...okRoutes, 'Utilisateur/authentification': { status: 400 } });
  await assert.rejects(
    new EdpClient({ fetchImpl: bad400.fetchImpl }).login('a', 'b'),
    EdpAuthError,
  );
});

test('contracts and the last reading are parsed', async () => {
  const { fetchImpl } = fakePortal(okRoutes);
  const client = new EdpClient({ fetchImpl });
  await client.login('a@b.fr', 'secret');
  assert.deepEqual(await client.getContracts(), ['123']);
  assert.deepEqual(await client.getReading('123'), { index: 4567, date: '2026-12-01' });
});

test('a reading without index is an error', async () => {
  const { fetchImpl } = fakePortal({
    ...okRoutes,
    'TableauDeBord/derniereConsommationFacturee/123': { body: { valeurIndex: null } },
  });
  await assert.rejects(new EdpClient({ fetchImpl }).getReading('123'), /no meter index/);
});

test('the default contract is the fallback when the list is empty', async () => {
  const { fetchImpl } = fakePortal({
    ...okRoutes,
    'Abonnement/contrats': { body: { resultats: [], nbTotalResultats: 0 } },
    'Abonnement/getContratParDefaut/': { body: { numeroContrat: '999' } },
  });
  assert.deepEqual(await new EdpClient({ fetchImpl }).getContracts(), ['999']);
});
