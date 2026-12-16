// Manifest `actions`: buttons of the Configuration screen, keyed like the manifest.

import { EdpAuthError } from './edp.js';

export const ACTIONS = {
  // Log in with the saved credentials and say how many contracts answer.
  async test_connection(gladys, { service }) {
    if (!service.configured) {
      return {
        en: 'Fill in your e-mail and password, then save.',
        fr: 'Renseignez votre e-mail et votre mot de passe, puis enregistrez.',
        de: 'Geben Sie E-Mail und Passwort ein und speichern Sie.',
        es: 'Introduzca su correo y contraseña, y guarde.',
      };
    }
    try {
      const contracts = await service.connect(service.config);
      return {
        en: `Connection OK: ${contracts.length} contract(s) found.`,
        fr: `Connexion réussie : ${contracts.length} contrat(s) trouvé(s).`,
        de: `Verbindung OK: ${contracts.length} Vertrag/Verträge gefunden.`,
        es: `Conexión correcta: ${contracts.length} contrato(s) encontrado(s).`,
      };
    } catch (err) {
      if (err instanceof EdpAuthError) {
        return {
          en: 'Eau de Paris refused the e-mail or password.',
          fr: "Eau de Paris a refusé l'e-mail ou le mot de passe.",
          de: 'Eau de Paris hat E-Mail oder Passwort abgelehnt.',
          es: 'Eau de Paris rechazó el correo o la contraseña.',
        };
      }
      throw err;
    }
  },
};
