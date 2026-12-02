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

const EMPTY_TRASH_TIMEOUT_MS = 20000;

this.trashclear = class extends ExtensionCommon.ExtensionAPI {
  getAPI(context) {
    return {
      trashclear: {
        async emptyTrash(accountId) {
          const { MailServices } = ChromeUtils.importESModule(
            "resource:///modules/MailServices.sys.mjs"
          );

          const account = MailServices.accounts.getAccount(accountId);
          if (!account) {
            throw new Error(`Unknown account: ${accountId}`);
          }

          const server = account.incomingServer;
          const trash = server.rootFolder.getFolderWithFlags(
            Components.interfaces.nsMsgFolderFlags.Trash
          );
          if (!trash) {
            throw new Error(`No trash folder for account: ${accountId}`);
          }

          // Thunderbird's EmptyTrash returns without calling the listener when
          // there is nothing to do, so skip that case instead of waiting.
          const deleted = trash.getTotalMessages(false);
          if (deleted <= 0) {
            return { deleted: 0 };
          }

          if (server.type !== "imap") {
            // Local and POP3 trash folders are emptied synchronously inside the
            // call; their implementation never invokes the url listener.
            trash.emptyTrash(null);
            return { deleted };
          }

          // IMAP deletes run through the server, so wait for the completion
          // listener. The timeout guards against going offline mid-flight,
          // where the listener would never fire.
          await new Promise((resolve, reject) => {
            let settled = false;
            let timer = null;
            const finish = (callback, value) => {
              if (settled) {
                return;
              }
              settled = true;
              if (timer !== null) {
                clearTimeout(timer);
              }
              callback(value);
            };
            timer = setTimeout(
              () =>
                finish(
                  reject,
                  new Error("Timeout while waiting for the IMAP server")
                ),
              EMPTY_TRASH_TIMEOUT_MS
            );

            trash.emptyTrash({
              onStartRunningUrl() {},
              onStopRunningUrl(url, status) {
                if (Components.isSuccessCode(status)) {
                  finish(resolve);
                } else {
                  finish(
                    reject,
                    new Error(
                      `Emptying the trash failed (0x${status.toString(16)})`
                    )
                  );
                }
              },
            });
          });

          return { deleted };
        },
      },
    };
  }
};
