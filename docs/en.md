# Eau de Paris

Follow the water meter of your Paris home from Gladys.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Eau de Paris** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your [Eau de Paris customer account](https://agence.eaudeparis.fr/). Optionally change the refresh interval (4 hours by default). Save, then use **Test the connection**: the integration shows how many contracts it found. The service is available in France only, and only through the cloud: your credentials are sent to Eau de Paris and nowhere else.

## Usage

Each contract becomes a water meter in the **Discovery** tab of Gladys. Add it to get two sensors, in liters: the **meter index**, and the **consumption since the previous reading**. Readings come from the operator: they change when Eau de Paris publishes a new one (often daily or less), not in real time.

## Scenes and dashboards

- **Trigger — New meter reading**: fires when a new index is published. Filter by meter; variables: index, consumption, reading date, contract.
- **Action — Refresh the meter reading**: reads the portal now (one meter, or all if none chosen). Outputs: index, consumption, new reading or not.
- **Widget — Water meter**: index, last consumption, reading date and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-eau-de-paris/issues).
