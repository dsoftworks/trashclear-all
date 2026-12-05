"use strict";

/*
 * TrashClear All – background logic.
 *
 * The popup only renders and asks for confirmation. All scanning and deleting
 * happens here, so an empty-trash run keeps going even if the popup closes.
 */

// Deleting in batches keeps the UI responsive and avoids one huge API call.
const DELETE_BATCH_SIZE = 100;

// Only one operation at a time: scanning while deleting would report stale counts.
let busy = false;

// Result of the most recent cleanup, so the popup can show it after being reopened.
const STORAGE_KEY = "lastRun";
let lastRun = null;
const storageReady = messenger.storage.local
  .get(STORAGE_KEY)
  .then((stored) => {
    const value = stored?.[STORAGE_KEY];
    if (Array.isArray(value?.results)) {
      lastRun = value;
    }
  })
  .catch(() => {});

async function withLock(task) {
  if (busy) {
    const error = new Error("Another operation is already running.");
    error.code = "busy";
    throw error;
  }
  busy = true;
  try {
    return await task();
  } finally {
    busy = false;
  }
}

/**
 * All trash folders that belong to a real account (unified/virtual folders are
 * skipped because they have no accountId and are just views).
 */
async function getTrashFolders() {
  const [folders, accounts] = await Promise.all([
    messenger.folders.query({ specialUse: ["trash"] }),
    messenger.accounts.list(),
  ]);

  const accountsById = new Map(accounts.map((account) => [account.id, account]));
  const result = [];

  for (const folder of folders) {
    const account = accountsById.get(folder.accountId);
    if (account) {
      result.push({ folder, account });
    }
  }

  return result;
}

async function countMessages(folderId) {
  const info = await messenger.folders.getFolderInfo(folderId);
  return info.totalMessageCount ?? 0;
}

/** Reads every message id of a folder, following the pagination of the API. */
async function collectMessageIds(folderId) {
  const ids = [];
  let page = await messenger.messages.list(folderId);

  for (const message of page.messages) {
    ids.push(message.id);
  }

  while (page.id) {
    page = await messenger.messages.continueList(page.id);
    for (const message of page.messages) {
      ids.push(message.id);
    }
  }

  return ids;
}

/**
 * Permanent delete. Thunderbird 137+ expects an options object, older versions
 * only accept the deprecated boolean argument.
 */
async function deletePermanently(messageIds) {
  try {
    await messenger.messages.delete(messageIds, {
      deletePermanently: true,
      isUserAction: true,
    });
  } catch (error) {
    await messenger.messages.delete(messageIds, true);
  }
}

async function emptyFolder(folderId) {
  const ids = await collectMessageIds(folderId);

  for (let offset = 0; offset < ids.length; offset += DELETE_BATCH_SIZE) {
    await deletePermanently(ids.slice(offset, offset + DELETE_BATCH_SIZE));
  }

  return ids.length;
}

/**
 * Re-displays the folder the user is currently looking at, if it was one of the
 * emptied ones. The folder notifications alone do not always repaint the
 * message list.
 */
async function refreshDisplayedFolder(entries, emptiedIds) {
  try {
    // getCurrent() is undefined in a background page, so ask for the active tab.
    const [tab] = await messenger.mailTabs.query({ active: true });
    const displayed = tab?.displayedFolder?.id;
    if (!displayed || !emptiedIds.has(displayed)) {
      return;
    }

    // Re-selecting the very same folder does not reload it. Switching to the
    // inbox and back forces the message list to repaint.
    const entry = entries.find(({ folder }) => folder.id === displayed);
    if (entry) {
      const inboxes = await messenger.folders.query({ specialUse: ["inbox"] });
      const inbox = inboxes.find(
        (folder) => folder.accountId === entry.folder.accountId
      );
      if (inbox && inbox.id !== displayed) {
        await messenger.mailTabs.update(tab.id, { displayedFolder: inbox.id });
      }
    }

    await messenger.mailTabs.update(tab.id, { displayedFolder: displayed });
  } catch (error) {
    // A failed refresh must not turn a successful cleanup into an error.
    console.error("trashclear folder refresh failed", error);
  }
}

async function scan() {
  await storageReady;
  const entries = await getTrashFolders();
  const accounts = [];

  for (const { folder, account } of entries) {
    const entry = {
      accountName: account.name,
      folderName: folder.name,
      count: 0,
      error: null,
    };

    try {
      entry.count = await countMessages(folder.id);
    } catch (error) {
      entry.error = describeError(error);
    }

    accounts.push(entry);
  }

  return { accounts, lastRun };
}

async function emptyAll() {
  await storageReady;
  const entries = await getTrashFolders();
  const results = [];

  for (const { folder, account } of entries) {
    const result = { accountName: account.name, deleted: 0, error: null };

    try {
      result.deleted = await emptyFolder(folder.id);
    } catch (error) {
      result.error = describeError(error);
    }

    results.push(result);
  }

  await refreshDisplayedFolder(
    entries,
    new Set(entries.map(({ folder }) => folder.id))
  );

  if (results.length > 0) {
    lastRun = { finishedAt: Date.now(), results };
    try {
      await messenger.storage.local.set({ [STORAGE_KEY]: lastRun });
    } catch {
      // A storage failure must not turn a successful cleanup into an error.
    }
  }

  return { results, lastRun };
}

function describeError(error) {
  return error?.message || String(error);
}

messenger.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const commands = {
    scan: () => withLock(scan),
    emptyAll: () => withLock(emptyAll),
  };

  const command = commands[message?.command];
  if (!command) {
    return false;
  }

  command().then(
    (response) => sendResponse({ ok: true, ...response }),
    (error) =>
      sendResponse({ ok: false, error: describeError(error), code: error?.code || null })
  );

  // Keeps the message channel open for the async response.
  return true;
});
