import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.js';
import { SCENE_ACTIONS } from '../src/scenes.js';

test('refresh_reading reads one meter and returns the declared outputs', async () => {
  const { gladys, service, config, portal } = setup();
  await service.connect(config);
  await service.refresh();
  portal.index = 1300;
  const out = await SCENE_ACTIONS.refresh_reading(gladys, {
    fields: { device: service.ids('C1').device },
    service,
  });
  assert.deepEqual(out, { index_liters: 1300, consumption_liters: 300, changed: true });
});

test('refresh_reading without device reads every contract', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  const out = await SCENE_ACTIONS.refresh_reading(gladys, { fields: {}, service });
  assert.equal(out.index_liters, 1000);
});

test('refresh_reading rejects an unknown device', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  await assert.rejects(
    SCENE_ACTIONS.refresh_reading(gladys, { fields: { device: 'nope' }, service }),
    /Unknown device/,
  );
});

test('the scene action is reachable through the fake Gladys', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  gladys.onSceneAction('refresh_reading', (fields) =>
    SCENE_ACTIONS.refresh_reading(gladys, { fields, service }),
  );
  const ack = await gladys.fake.sceneAction('refresh_reading', {});
  assert.equal(ack.success, true);
});
