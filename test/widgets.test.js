import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { setup } from './helpers.js';
import { WATER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const widget = WIDGETS[WATER_STATUS_WIDGET];

test('the connected content is valid and its live tiles use published features', async () => {
  const { gladys, service, config } = setup();
  await service.connect(config);
  await service.publishDevices();
  await service.refresh();
  const content = await widget.get(gladys, { service });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    gladys.fake.discoveredDevices.flatMap((d) => d.features.map((f) => f.external_id)),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.has(tile.device_feature), tile.device_feature);
  }
});

test('the not-connected content is valid', async () => {
  const { gladys, service } = setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { service })), []);
});

test('the refresh button reads the portal', async () => {
  const { gladys, service, config, portal } = setup();
  await service.connect(config);
  await service.refresh();
  portal.index = 1500;
  const toast = await widget.action(gladys, {
    actionKey: 'refresh',
    params: { device: service.ids('C1').device },
    service,
  });
  assert.ok(toast.en);
  assert.equal(service.reading('C1').index, 1500);
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, service }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes.length, 1);
});
