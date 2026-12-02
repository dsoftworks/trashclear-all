# ATN listing (addons.thunderbird.net)

Copy-paste material for the submission form. Version 1.0.0.

## Fields

| Field | Value |
|---|---|
| Name | TrashClear All |
| Categories | Folders and Filters (Ordner und Filter) |
| Tags | trash, empty trash, cleanup, multiple accounts, mailbox |
| License | Mozilla Public License 2.0 |
| Homepage | https://github.com/dsoftworks/trashclear-all |
| Support | https://github.com/dsoftworks/trashclear-all/issues |
| Support email | cdiekow@dsoftworks.de |
| Privacy policy | not required — the add-on collects no data |
| Requires | Thunderbird 128.0 or newer (from the manifest) |

## English

### Summary (max. 250 characters)

Empty the trash folder of all your Thunderbird accounts at once, with a
confirmation dialog that lists every account and its message count.

### Description

Thunderbird empties the trash one account at a time. With several mail
accounts, that is the same three clicks over and over.

TrashClear All replaces them with a single toolbar button:

1. The dialog lists every account with the number of messages in its trash.
2. One click on "Empty all trash folders" deletes those messages permanently.
3. The result list shows how many messages were deleted per account — and
   reports failures instead of skipping an account silently.

The last cleanup stays visible when you reopen the popup, so you can check
afterwards what happened.

Works with IMAP, POP3 and local folders. German and English interface.

Nothing is deleted without the confirmation step. The add-on has no telemetry
and talks to no server other than your own mail servers.

Good to know:

- Deleted messages are gone permanently; they are not moved to a second trash.
- Local folders are deleted from but not compacted. Thunderbird compacts them
  on its own schedule, or use *Right click → Compact*.
- Subfolders inside a trash folder are removed together with it, exactly like Thunderbird's own Empty Trash command does.

### Notes to reviewer

What it does:

- Finds trash folders with `folders.query({ specialUse: ["trash"] })` and reads
  their message counts with `folders.getFolderInfo()`.
- After the user confirms in the popup, it calls Thunderbird's own
  `nsIMsgFolder.emptyTrash()` for every trash folder through a small experiment
  API (`api/`). This is the same operation as the built-in Empty Trash command
  and is required because `messages.delete(deletePermanently: true)` only sets
  the IMAP `\Deleted` flag without expunging, leaving the messages on the
  server until Thunderbird exits.
- The experiment exposes a single function, `emptyTrash(accountId)`: it looks
  up the account's trash folder, calls `emptyTrash()` and returns the message
  count. It does not touch any other folder or message.
- If the privileged API is unavailable, the add-on falls back to
  `messages.list()` plus batched `messages.delete()`.
- Shows the result per account and stores the last run in `storage.local`, so
  it survives reopening the popup and restarting Thunderbird.

Permissions:

- `accountsRead` — enumerate accounts and folders, identify trash folders.
- `messagesRead` — read message ids inside the trash folders. Message content
  is never read.
- `messagesDelete` — delete those messages.
- `storage` — keep the last run (account names, counts, timestamp) locally.

There is no remote code, no network request and no telemetry. No host
permissions are requested.

The validator warns about `accountsRead`, `messagesRead` and `messagesDelete`
because they are Thunderbird MailExtensions permissions and therefore not part
of the Firefox permission list used by that check.

How to test:

1. Move a few messages into the trash of any account.
2. Click the toolbar button, compare the count, confirm.
3. Check that the trash is empty and the result list matches.
4. Reopen the popup: the last run is shown.
5. Repeat once with the trash already empty: the popup reports that there is
   nothing to empty.

## Deutsch

### Kurzbeschreibung (max. 250 Zeichen)

Leert den Papierkorb aller Thunderbird-Konten auf einmal — mit einem
Bestätigungsdialog, der jedes Konto und seine Nachrichtenzahl auflistet.

### Beschreibung

Thunderbird leert den Papierkorb Konto für Konto. Bei mehreren Postfächern
sind das immer wieder dieselben drei Klicks.

TrashClear All macht daraus einen einzigen Button in der Toolbar:

1. Der Dialog listet jedes Konto mit der Anzahl der Nachrichten im Papierkorb.
2. Ein Klick auf „Alle Papierkörbe leeren" löscht diese Nachrichten endgültig.
3. Die Ergebnisliste zeigt pro Konto, wie viele Nachrichten gelöscht wurden —
   und meldet Fehler, statt ein Konto stillschweigend zu überspringen.

Der letzte Lauf bleibt sichtbar, wenn du das Popup erneut öffnest, sodass du
das Ergebnis auch später noch prüfen kannst.

Funktioniert mit IMAP, POP3 und lokalen Ordnern. Oberfläche auf Deutsch und
Englisch.

Ohne Bestätigung wird nichts gelöscht. Das Add-on hat keine Telemetrie und
spricht mit keinem Server außer deinen eigenen Mailservern.

Gut zu wissen:

- Gelöschte Nachrichten sind endgültig weg; sie landen nicht in einem zweiten
  Papierkorb.
- Lokale Ordner werden geleert, aber nicht komprimiert. Das erledigt
  Thunderbird nach eigenem Zeitplan, oder manuell per *Rechtsklick →
  Komprimieren*.
- Unterordner innerhalb eines Papierkorbs werden mitgelöscht, genau wie beim eingebauten Befehl „Papierkorb leeren“.

### Hinweise für die Prüfung

Was das Add-on tut:

- Findet Papierkörbe über `folders.query({ specialUse: ["trash"] })` und liest
  die Nachrichtenzahl mit `folders.getFolderInfo()`.
- Nach der Bestätigung im Popup ruft das Add-on für jeden Papierkorb
  Thunderbirds eigenes `nsIMsgFolder.emptyTrash()` über eine kleine
  Experiment-API (`api/`) auf. Das ist dieselbe Operation wie der eingebaute
  Befehl „Papierkorb leeren" und nötig, weil
  `messages.delete(deletePermanently: true)` bei IMAP nur das
  `\Deleted`-Flag setzt und nicht expungt — die Nachrichten blieben sonst bis
  zum Beenden von Thunderbird auf dem Server.
- Die Experiment-API stellt genau eine Funktion bereit,
  `emptyTrash(accountId)`: Sie sucht den Papierkorb des Kontos, ruft
  `emptyTrash()` auf und liefert die Nachrichtenzahl. Andere Ordner oder
  Nachrichten werden nicht angefasst.
- Ist die privilegierte API nicht verfügbar, greift der Fallback auf
  `messages.list()` und blockweises `messages.delete()`.
- Zeigt das Ergebnis pro Konto und speichert den letzten Lauf in
  `storage.local`, damit er Popup-Schließen und Neustarts übersteht.

Berechtigungen:

- `accountsRead` — Konten und Ordner auflisten, Papierkörbe identifizieren.
- `messagesRead` — Message-IDs im Papierkorb lesen. Nachrichteninhalte werden
  nie gelesen.
- `messagesDelete` — diese Nachrichten löschen.
- `storage` — letzten Lauf lokal speichern (Kontonamen, Zahlen, Zeitstempel).

Kein Remote-Code, keine Netzwerkanfragen, keine Telemetrie. Es werden keine
Host-Berechtigungen angefordert.

Der Validator warnt bei `accountsRead`, `messagesRead` und `messagesDelete`, weil
das Thunderbird-MailExtensions-Rechte sind und damit nicht in der
Firefox-Berechtigungsliste dieser Prüfung stehen.

Testablauf:

1. Ein paar Nachrichten in den Papierkorb eines Kontos verschieben.
2. Toolbar-Button klicken, Zahl vergleichen, bestätigen.
3. Prüfen, dass der Papierkorb leer ist und die Ergebnisliste passt.
4. Popup erneut öffnen: der letzte Lauf wird angezeigt.
5. Einmal mit bereits leerem Papierkorb wiederholen: das Popup meldet, dass
   nichts zu leeren ist.

## Screenshots

Empfohlen: zwei Bilder, mindestens 640 px breit.

1. Bestätigungsdialog mit mehreren Konten und Nachrichtenzahlen
2. Ergebnisliste nach dem Lauf

## Checkliste vor dem Absenden

- [ ] XPI aus dem GitHub-Release `v1.0.0` verwenden
- [ ] Quellcode-Verweis auf das öffentliche Repository setzen
- [ ] Notes to reviewer einfügen (wegen `messagesDelete` und `storage`)
- [ ] Kategorien und Tags gesetzt
- [ ] Screenshots hochgeladen
- [ ] Nach der Freigabe: XPI ist signiert, GitHub-Release ggf. um den
      signierten Build ergänzen
