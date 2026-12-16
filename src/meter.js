// -----------------------------------------------------------------------------
// The water meter: one Gladys device per Eau de Paris contract.
//
// The service logs in, lists the contracts, publishes one device each and
// turns every new meter reading into states and a `new_reading` scene event.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { EdpAuthError, EdpClient } from './edp.js';

const logger = createLogger({ name: 'meter' });

export const DEVICE_TYPE = 'water-meter';
export const NEW_READING_TRIGGER = 'new_reading';
export const SCENE_TRIGGER_KEYS = [NEW_READING_TRIGGER];

// Feature keys, kept in one place so discovery and publication agree.
const FEATURE = { INDEX: 'index', LAST_CONSUMPTION: 'last_consumption' };
const MAX_LITERS = 100_000_000;
const DEFAULT_STATE_FILE = '/data/state.json';
const HOUR_MS = 3_600_000;
// Gladys' poll ticks drift: a read due within the next half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class MeterService {
  constructor(gladys, { fetchImpl, stateFile = DEFAULT_STATE_FILE, now = Date.now } = {}) {
    this.gladys = gladys;
    this.fetchImpl = fetchImpl;
    this.stateFile = stateFile;
    this.now = now;
    this.config = null;
    this.client = null;
    this.contracts = [];
    // contract -> { index, date, consumption, readAt }
    this.readings = new Map();
    this.lastPoll = null;
    this.stateLoaded = false;
  }

  /** Last known reading of a contract (for the widget), or undefined. */
  reading(contract) {
    return this.readings.get(contract);
  }

  /** Whether credentials are filled in. */
  get configured() {
    return Boolean(this.config?.email && this.config?.password);
  }

  /** Platform id → contract number of a device `external_id`. */
  contractOf(externalId) {
    return this.contracts.find(
      (c) => this.gladys.externalIds(DEVICE_TYPE, c).device === externalId,
    );
  }

  ids(contract) {
    return this.gladys.externalIds(DEVICE_TYPE, contract);
  }

  async loadState() {
    if (this.stateLoaded) return;
    this.stateLoaded = true;
    try {
      const saved = JSON.parse(await readFile(this.stateFile, 'utf8'));
      for (const [contract, reading] of Object.entries(saved)) this.readings.set(contract, reading);
    } catch {
      // First start, or unreadable file: the readings start from scratch.
    }
  }

  async saveState() {
    try {
      await mkdir(dirname(this.stateFile), { recursive: true });
      await writeFile(this.stateFile, JSON.stringify(Object.fromEntries(this.readings)));
    } catch (err) {
      // Not fatal: only the "consumption since last reading" is lost on restart.
      logger.warn(`Cannot save ${this.stateFile}: ${err.message}`);
    }
  }

  /**
   * Apply the configuration, log in and list the contracts.
   * Throws EdpAuthError on bad credentials.
   */
  async connect(config) {
    this.config = config;
    this.contracts = [];
    if (!this.configured) return [];
    await this.loadState();
    this.client = new EdpClient({ fetchImpl: this.fetchImpl });
    await this.client.login(config.email, config.password);
    this.contracts = await this.client.getContracts();
    logger.info(`Logged in, ${this.contracts.length} contract(s)`);
    return this.contracts;
  }

  buildDevice(contract) {
    const ids = this.ids(contract);
    const feature = (key, name) => ({
      name,
      external_id: ids.feature(key),
      category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
      type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
      unit: DEVICE_FEATURE_UNITS.LITER,
      min: 0,
      max: MAX_LITERS,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    });
    return {
      name: `Eau de Paris ${contract}`,
      external_id: ids.device,
      // Polled once a minute at most; the refresh interval of the config is
      // applied by skipping the polls in between (see onPoll).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        feature(FEATURE.INDEX, 'Meter index'),
        feature(FEATURE.LAST_CONSUMPTION, 'Consumption since previous reading'),
      ],
    };
  }

  buildDevices() {
    return this.contracts.map((contract) => this.buildDevice(contract));
  }

  async publishDevices() {
    await this.gladys.publishDiscoveredDevices(this.buildDevices());
  }

  /**
   * Read the portal for one contract (or all), publish the states and fire
   * `new_reading` when the index moved. Resolves the readings by contract.
   */
  async refresh(contract) {
    if (!this.client) throw new Error('Not connected to Eau de Paris');
    const targets = contract ? [contract] : this.contracts;
    const results = {};
    for (const target of targets) {
      results[target] = await this.refreshContract(target);
    }
    await this.saveState();
    this.lastPoll = this.now();
    return results;
  }

  async refreshContract(contract) {
    let fresh;
    try {
      fresh = await this.client.getReading(contract);
    } catch (err) {
      if (!(err instanceof EdpAuthError)) throw err;
      // The session expired: log in again once.
      await this.client.login(this.config.email, this.config.password);
      fresh = await this.client.getReading(contract);
    }
    const previous = this.readings.get(contract);
    const changed = !previous || fresh.index !== previous.index;
    // Consumption between the two last distinct readings; kept until the next.
    let consumption = previous?.consumption ?? null;
    if (previous && changed && fresh.index >= previous.index) {
      consumption = fresh.index - previous.index;
    }
    const reading = { index: fresh.index, date: fresh.date, consumption, readAt: this.now() };
    this.readings.set(contract, reading);

    const ids = this.ids(contract);
    const states = [{ device_feature_external_id: ids.feature(FEATURE.INDEX), state: fresh.index }];
    if (consumption !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.LAST_CONSUMPTION),
        state: consumption,
      });
    }
    await this.gladys.publishStates(states);

    // First sight of a contract is a baseline, not an event.
    if (previous && changed) {
      await this.gladys.publishSceneEvent(NEW_READING_TRIGGER, {
        device: ids.device,
        contract,
        index_liters: fresh.index,
        consumption_liters: consumption ?? 0,
        reading_date: fresh.date ?? '',
      });
    }
    return { ...reading, changed };
  }

  /**
   * Gladys poll: read at the interval the user chose (`refresh_hours`).
   * Resolves true when the portal was read, false when the poll was skipped.
   */
  async onPoll() {
    if (!this.client) return false;
    const interval = this.config.refresh_hours * HOUR_MS;
    if (this.lastPoll !== null && this.now() - this.lastPoll < interval - POLL_TOLERANCE_MS)
      return false;
    await this.refresh();
    return true;
  }
}
