import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults with empty credentials', () => {
  assert.deepEqual(normalizeConfig(), { ...DEFAULT_CONFIG, email: '', password: '' });
});

test('normalizeConfig trims the e-mail and coerces the interval', () => {
  const config = normalizeConfig({ email: ' a@b.fr ', password: 'x', refresh_hours: '6' });
  assert.equal(config.email, 'a@b.fr');
  assert.equal(config.refresh_hours, 6);
});

test('normalizeConfig bounds the interval', () => {
  assert.equal(normalizeConfig({ refresh_hours: 0 }).refresh_hours, 4);
  assert.equal(normalizeConfig({ refresh_hours: 99 }).refresh_hours, 24);
  assert.equal(normalizeConfig({ refresh_hours: 'abc' }).refresh_hours, 4);
});
