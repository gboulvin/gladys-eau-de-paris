# Eau de Paris

Verfolgen Sie den Wasserzähler Ihrer Pariser Wohnung in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Eau de Paris** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres [Eau-de-Paris-Kundenkontos](https://agence.eaudeparis.fr/) ein. Optional ändern Sie das Aktualisierungsintervall (standardmäßig 4 Stunden). Speichern Sie und nutzen Sie dann **Verbindung testen**: die Integration zeigt, wie viele Verträge sie gefunden hat. Der Dienst gibt es nur in Frankreich und nur über die Cloud: Ihre Zugangsdaten gehen ausschließlich an Eau de Paris.

## Verwendung

Jeder Vertrag wird im Tab **Erkennung** von Gladys zu einem Wasserzähler. Fügen Sie ihn hinzu, um zwei Sensoren in Litern zu erhalten: den **Zählerstand** und den **Verbrauch seit der vorherigen Ablesung**. Die Werte stammen vom Betreiber: sie ändern sich, wenn Eau de Paris eine neue Ablesung veröffentlicht (oft täglich oder seltener), nicht in Echtzeit.

## Szenen und Dashboards

- **Auslöser — Neue Zählerablesung**: wird ausgelöst, wenn ein neuer Zählerstand veröffentlicht wird. Filter nach Zähler; Variablen: Zählerstand, Verbrauch, Ablesedatum, Vertrag.
- **Aktion — Zählerablesung aktualisieren**: liest das Portal sofort (ein Zähler, oder alle, wenn keiner gewählt ist). Ausgaben: Zählerstand, Verbrauch, neue Ablesung oder nicht.
- **Widget — Wasserzähler**: Zählerstand, letzter Verbrauch, Ablesedatum und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-eau-de-paris/issues).
