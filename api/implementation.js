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

          const trash = account.incomingServer.rootFolder.getFolderWithFlags(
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

          await new Promise((resolve, reject) => {
            trash.emptyTrash({
              onStartRunningUrl() {},
              onStopRunningUrl(url, status) {
                if (Components.isSuccessCode(status)) {
                  resolve();
                } else {
                  reject(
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
