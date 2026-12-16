// -----------------------------------------------------------------------------
// Dashboard widget: the meter at a glance. The live tiles follow the published
// states, the status rows are computed here (see requestWidgetRefresh).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const WATER_STATUS_WIDGET = 'water_status';
const ACTIONS = { REFRESH: 'refresh' };

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value).slice(0, 40)
    : date.toISOString().slice(0, 10);
}

export const WIDGETS = {
  [WATER_STATUS_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${WATER_STATUS_WIDGET}`);
      const [contract] = service.contracts;
      if (!contract) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'status',
              items: [
                {
                  label: { en: 'Account', fr: 'Compte', de: 'Konto', es: 'Cuenta' },
                  icon: 'user-x',
                  value: {
                    en: 'Not connected',
                    fr: 'Non connecté',
                    de: 'Nicht verbunden',
                    es: 'No conectado',
                  },
                  color: WIDGET_COLORS.WARNING,
                },
              ],
            },
          ],
        };
      }
      const ids = service.ids(contract);
      const reading = service.reading(contract);
      return {
        ttl_seconds: 600,
        components: [
          {
            type: 'value',
            label: { en: 'Meter index', fr: 'Index du compteur', de: 'Zählerstand', es: 'Índice' },
            icon: 'droplet',
            device_feature: ids.feature('index'),
          },
          {
            type: 'value',
            label: {
              en: 'Last consumption',
              fr: 'Dernière consommation',
              de: 'Letzter Verbrauch',
              es: 'Último consumo',
            },
            icon: 'trending-up',
            device_feature: ids.feature('last_consumption'),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Contract', fr: 'Contrat', de: 'Vertrag', es: 'Contrato' },
                icon: 'file-text',
                value: contract.slice(0, 40),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Reading date',
                  fr: 'Date du relevé',
                  de: 'Ablesedatum',
                  es: 'Fecha de lectura',
                },
                icon: 'calendar',
                value: reading?.date ? formatDate(reading.date) : '-',
                color: reading?.date ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: { device: ids.device } },
          },
        ],
      };
    },

    async action(gladys, { actionKey, params, service }) {
      logger.info(`onWidgetAction <- ${WATER_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) throw new Error(`Unknown widget action: ${actionKey}`);
      const contract = service.contractOf(params.device);
      if (!contract) throw new Error('Unknown device');
      await service.refresh(contract);
      return {
        en: 'Reading refreshed.',
        fr: 'Relevé actualisé.',
        de: 'Ablesung aktualisiert.',
        es: 'Lectura actualizada.',
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
