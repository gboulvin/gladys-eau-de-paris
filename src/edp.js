// -----------------------------------------------------------------------------
// Client of the Eau de Paris customer portal (agence.eaudeparis.fr).
//
// The portal runs on the "Agence en ligne" platform, which the community
// integration `acesyde/hassio_agur_integration` already drives. The calls
// below follow the same exchange: a temporary token, the login, the contract
// list, then the last meter reading of a contract. The portal publishes no
// documentation: if it changes, only this file has to follow.
//
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

import { randomUUID } from 'node:crypto';

export const BASE_URL = 'https://agence.eaudeparis.fr/webapi/';
// Public application credentials of the portal's own web front-end (they
// identify the app, not the user: the user's secret is the password).
const CLIENT_ID = 'AEL-TOKEN-EDP-PRD';
const ACCESS_KEY = 'EDP-2-hjkUyGHT-M-PRD';
const TIMEOUT_MS = 15_000;
const PAGE_SIZE = 25;
const MAX_PAGES = 20;

export class EdpAuthError extends Error {}
export class EdpApiError extends Error {}

export class EdpClient {
  constructor({ fetchImpl = fetch, baseUrl = BASE_URL } = {}) {
    this.fetch = fetchImpl;
    this.baseUrl = baseUrl;
    this.token = null;
    this.conversationId = null;
    this.cookies = new Map();
  }

  async request(path, { method = 'GET', body, params, token } = {}) {
    const url = new URL(path, this.baseUrl);
    for (const [key, value] of Object.entries(params ?? {})) {
      url.searchParams.set(key, String(value));
    }
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (this.conversationId) headers.ConversationId = this.conversationId;
    if (token ?? this.token) headers.Token = token ?? this.token;
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    }

    let response;
    try {
      response = await this.fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new EdpApiError(`Eau de Paris is unreachable: ${err.message}`);
    }
    // The portal ties the session to a cookie: keep it by hand.
    for (const cookie of response.headers.getSetCookie?.() ?? []) {
      const [pair] = cookie.split(';');
      const index = pair.indexOf('=');
      if (index > 0) this.cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1));
    }
    if (response.status === 401 || response.status === 403) {
      throw new EdpAuthError(`Eau de Paris refused the request (HTTP ${response.status})`);
    }
    if (!response.ok) {
      throw new EdpApiError(`Eau de Paris HTTP ${response.status}`);
    }
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  /** Open a session. Throws EdpAuthError on bad credentials. */
  async login(email, password) {
    this.token = null;
    this.cookies.clear();
    this.conversationId = `JS-WEB-Netscape-${randomUUID()}`;
    const temporary = await this.request('Acces/generateToken', {
      method: 'POST',
      token: ACCESS_KEY,
      body: {
        AccessKey: ACCESS_KEY,
        ClientId: CLIENT_ID,
        ConversationId: this.conversationId,
      },
    });
    this.token = temporary?.token;
    if (!this.token) throw new EdpApiError('Eau de Paris returned no session token');

    let session;
    try {
      session = await this.request('Utilisateur/authentification', {
        method: 'POST',
        body: { identifiant: email, motDePasse: password },
      });
    } catch (err) {
      // 400 is what the portal answers to a wrong login.
      if (err instanceof EdpApiError && /HTTP 400/.test(err.message)) {
        throw new EdpAuthError('Invalid e-mail or password');
      }
      throw err;
    }
    if (!session?.tokenAuthentique) throw new EdpAuthError('Invalid e-mail or password');
    this.token = session.tokenAuthentique;
  }

  /** @returns {Promise<string[]>} the contract numbers of the account */
  async getContracts() {
    const numbers = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const response = await this.request('Abonnement/contrats', {
        params: {
          userWebId: '',
          recherche: '',
          tri: 'NumeroContrat',
          triDecroissant: 'false',
          indexPage: page,
          nbElements: PAGE_SIZE,
        },
      });
      const rows = Array.isArray(response?.resultats) ? response.resultats : [];
      for (const row of rows) {
        if (typeof row?.numeroContrat === 'string' && !numbers.includes(row.numeroContrat)) {
          numbers.push(row.numeroContrat);
        }
      }
      if (rows.length < PAGE_SIZE || numbers.length >= (response?.nbTotalResultats ?? 0)) break;
    }
    if (numbers.length === 0) {
      const fallback = await this.request('Abonnement/getContratParDefaut/');
      if (typeof fallback?.numeroContrat === 'string') numbers.push(fallback.numeroContrat);
    }
    return numbers;
  }

  /**
   * Last meter reading of a contract.
   * @returns {Promise<{ index: number, date: string | null }>} index in liters
   */
  async getReading(contract) {
    const response = await this.request(
      `TableauDeBord/derniereConsommationFacturee/${encodeURIComponent(contract)}`,
    );
    const index = Number(response?.valeurIndex);
    if (response?.valeurIndex === null || !Number.isFinite(index) || index < 0) {
      throw new EdpApiError('Eau de Paris returned no meter index');
    }
    const date = typeof response.dateReleve === 'string' ? response.dateReleve : null;
    return { index, date };
  }
}
