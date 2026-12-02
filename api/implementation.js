"use strict";

/*
 * Small privileged API used to empty a trash folder the same way Thunderbird's
 * own "Empty Trash" command does. The MailExtensions API can only delete
 * individual messages, which on IMAP sets the \Deleted flag but does not
 * expunge them - the messages stay on the server until Thunderbird exits.
 */

var { ExtensionCommon } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionCommon.sys.mjs"
);

const FLAGS = Components.interfaces.nsMsgFolderFlags;
const POLL_INTERVAL_MS = 250;
const EMPTY_TRASH_TIMEOUT_MS = 30000;

function getTrashFolder(server) {
  return server.rootFolder.getFolderWithFlags(FLAGS.Trash);
}

function remainingMessages(server) {
  try {
    const trash = getTrashFolder(server);
    return trash ? trash.getTotalMessages(false) : 0;
  } catch {
    // The folder can be recreated while the operation is running.
    return 0;
  }
}

async function emptyTrashImpl(accountId) {
  const { MailServices } = ChromeUtils.importESModule(
    "resource:///modules/MailServices.sys.mjs"
  );

  const account = MailServices.accounts.getAccount(accountId);
  if (!account) {
    throw new Error(`Unknown account: ${accountId}`);
  }

  const server = account.incomingServer;
  const trash = getTrashFolder(server);
  if (!trash) {
    throw new Error(`No trash folder for account: ${accountId}`);
  }

  const deleted = trash.getTotalMessages(false);
  if (deleted <= 0) {
    return { deleted: 0 };
  }

  // Thunderbird's own code calls emptyTrash(null); a JavaScript listener object
  // does not survive the XPConnect boundary, so completion is observed by
  // polling the remaining message count instead.
  trash.emptyTrash(null);

  if (server.type !== "imap") {
    // Local and POP3 trash folders are emptied synchronously.
    return { deleted };
  }

  const deadline = Date.now() + EMPTY_TRASH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    if (remainingMessages(server) <= 0) {
      return { deleted };
    }
  }

  throw new Error("Timeout while waiting for the IMAP server");
}

this.trashclear = class extends ExtensionCommon.ExtensionAPI {
  getAPI(context) {
    return {
      trashclear: {
        async emptyTrash(accountId) {
          try {
            return await emptyTrashImpl(accountId);
          } catch (error) {
            // Surface the real reason instead of "An unexpected error occurred".
            throw new Error(
              `emptyTrash failed: ${error?.name || "Error"}: ${
                error?.message || error
              }`
            );
          }
        },
      },
    };
  }
};
