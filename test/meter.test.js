import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_FEATURE_CATEGORIES } from '@gladysassistant/integration-sdk';
import { setup } from './helpers.js';
import { NEW_READING_TRIGGER } from '../src/meter.js';

test('each contract is published as a device Gladys accepts, with the required columns', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  await service.publishDevices(); // the fake refuses an invalid payload (400)
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of device.features) {
    assert.equal(feature.category, DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR);
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id is built from the contract number', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  assert.equal(
    service.buildDevice('C1').external_id,
    gladys.externalIds('water-meter', 'C1').device,
  );
  assert.equal(service.contractOf(service.buildDevice('C1').external_id), 'C1');
});

test('the first reading is a baseline: states, no scene event', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  await service.refresh();
  assert.equal(gladys.fake.lastState(service.ids('C1').feature('index')), 1000);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a new index publishes the consumption and fires new_reading once', async () => {
  const { gladys, service, config, portal } = setup();
  await service.connect(config);
  await service.refresh();
  portal.index = 1250;
  const results = await service.refresh('C1');
  assert.equal(results.C1.consumption, 250);
  assert.equal(gladys.fake.lastState(service.ids('C1').feature('last_consumption')), 250);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, NEW_READING_TRIGGER);
  assert.equal(event.data.consumption_liters, 250);
  assert.equal(event.data.device, service.ids('C1').device);
  await service.refresh('C1'); // same index: nothing new
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('the poll honours the refresh interval of the config', async () => {
  const { service, config, time, portal } = setup();
  await service.connect({ ...config, refresh_hours: 4 });
  assert.equal(await service.onPoll(), true);
  time.advance(60_000);
  assert.equal(await service.onPoll(), false, 'one minute later: skipped');
  time.advance(4 * 3_600_000);
  portal.index = 1100;
  assert.equal(await service.onPoll(), true);
});

test('an expired session logs in again once', async () => {
  const { service, config, portal } = setup();
  await service.connect(config);
  const real = service.client.getReading.bind(service.client);
  let first = true;
  service.client.getReading = async (c) => {
    if (first) {
      first = false;
      const { EdpAuthError } = await import('../src/edp.js');
      throw new EdpAuthError('expired');
    }
    return real(c);
  };
  await service.refresh();
  assert.equal(portal.logins, 2);
});

test('without credentials nothing is published', async () => {
  const { service } = setup();
  assert.deepEqual(await service.connect({ email: '', password: '' }), []);
  assert.deepEqual(service.buildDevices(), []);
});
