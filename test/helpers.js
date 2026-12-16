import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MeterService } from '../src/meter.js';
import { normalizeConfig } from '../src/config.js';

// A fake portal whose meter index can be changed by the test.
export function setup({ indexes = [1000] } = {}) {
  const portal = { index: indexes[0], logins: 0, fail: false };
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname.replace('/webapi/', '');
    const json = (body, status = 200) => ({
      ok: status < 400,
      status,
      headers: { getSetCookie: () => [] },
      text: async () => JSON.stringify(body),
    });
    if (path === 'Acces/generateToken') return json({ token: 't' });
    if (path === 'Utilisateur/authentification') {
      portal.logins += 1;
      return json({ tokenAuthentique: 'k' });
    }
    if (path === 'Abonnement/contrats') {
      return json({ resultats: [{ numeroContrat: 'C1' }], nbTotalResultats: 1 });
    }
    if (portal.fail) return json({}, 500);
    return json({ valeurIndex: portal.index, dateReleve: '2026-12-01' });
  };
  const gladys = createFakeGladys();
  let clock = 0;
  const time = { advance: (ms) => (clock += ms) };
  const service = new MeterService(gladys, {
    fetchImpl,
    stateFile: `/tmp/edp-test-${process.pid}-${Math.random()}.json`,
    now: () => clock,
  });
  const config = normalizeConfig({ email: 'a@b.fr', password: 'pw' });
  return { gladys, service, config, portal, time };
}
