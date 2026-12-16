// -----------------------------------------------------------------------------
// Scene actions, keyed by the `key` declared in the manifest `scene_actions`.
// The scene TRIGGER (`new_reading`) is fired by src/meter.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the portal now. Without a device, every contract is read. Throwing
  // fails this action only: the scene logs it and goes on.
  async refresh_reading(gladys, { fields, service }) {
    logger.info(`Scene action refresh_reading <- ${fields.device ?? 'all contracts'}`);
    const contract = fields.device ? service.contractOf(fields.device) : undefined;
    if (fields.device && !contract) throw new Error('Unknown device');
    const results = await service.refresh(contract);
    const [first] = Object.values(results);
    return {
      index_liters: first?.index ?? 0,
      consumption_liters: first?.consumption ?? 0,
      changed: Object.values(results).some((r) => r.changed),
    };
  },
};
