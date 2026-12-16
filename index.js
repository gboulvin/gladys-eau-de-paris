// -----------------------------------------------------------------------------
// Entry point of the Eau de Paris integration: SDK wiring only. The work lives
// in src/meter.js (service), src/edp.js (portal client), src/scenes.js,
// src/widgets.js and src/actions.js. Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { EdpAuthError } from './src/edp.js';
import { MeterService } from './src/meter.js';
import { ACTIONS } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = new MeterService(gladys);
service.config = normalizeConfig();

const MESSAGES = {
  missing: {
    en: 'Enter your Eau de Paris e-mail and password.',
    fr: 'Renseignez votre e-mail et votre mot de passe Eau de Paris.',
    de: 'Geben Sie Ihre Eau-de-Paris-E-Mail und Ihr Passwort ein.',
    es: 'Introduzca su correo y contraseña de Eau de Paris.',
  },
  auth: {
    en: 'Eau de Paris refused the e-mail or password.',
    fr: "Eau de Paris a refusé l'e-mail ou le mot de passe.",
    de: 'Eau de Paris hat E-Mail oder Passwort abgelehnt.',
    es: 'Eau de Paris rechazó el correo o la contraseña.',
  },
  unreachable: {
    en: 'Eau de Paris is unreachable, retrying later.',
    fr: 'Eau de Paris est injoignable, nouvel essai plus tard.',
    de: 'Eau de Paris ist nicht erreichbar, später erneut versuchen.',
    es: 'Eau de Paris no responde, se reintentará más tarde.',
  },
};

// Log in, publish the contracts as devices, read them once, report the status.
async function initialize(rawConfig) {
  const config = normalizeConfig(rawConfig);
  try {
    await service.connect(config);
  } catch (err) {
    service.config = config;
    const auth = err instanceof EdpAuthError;
    logger.error(`Eau de Paris login failed: ${err.message}`);
    await gladys.setConnectionStatus(false, auth ? MESSAGES.auth : MESSAGES.unreachable);
    refreshWidgets(gladys);
    return;
  }
  if (!service.configured) {
    await gladys.setConnectionStatus(false, MESSAGES.missing);
    return;
  }
  await service.publishDevices();
  try {
    await service.refresh();
  } catch (err) {
    // The devices exist: the next poll retries.
    logger.warn(`First reading failed: ${err.message}`);
  }
  await gladys.setConnectionStatus(true);
  refreshWidgets(gladys);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the contracts');
  if (service.contracts.length === 0 && service.configured) {
    await service.connect(service.config);
  }
  await service.publishDevices();
});

// Gladys polls the devices once a minute; the user's interval is applied by
// the service, which skips the polls in between.
gladys.onPoll(async () => {
  try {
    await service.onPoll();
  } catch (err) {
    logger.error(`Poll failed: ${err.message}`);
    throw err;
  }
});

for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, () => handler(gladys, { service }));
}

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, service }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, service }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  await initialize(newConfig);
});

gladys.on('connected', async () => {
  try {
    await initialize(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, MESSAGES.unreachable).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Eau de Paris integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
