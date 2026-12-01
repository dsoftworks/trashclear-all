"use strict";

const statusNode = document.getElementById("status");
const errorNode = document.getElementById("error");
const accountsNode = document.getElementById("accounts");
const resultsNode = document.getElementById("results");
const lastRunNode = document.getElementById("lastRun");
const lastRunLabel = document.getElementById("lastRunLabel");
const lastResultsNode = document.getElementById("lastResults");
const noticeNode = document.getElementById("notice");
const actionsNode = document.getElementById("actions");
const confirmButton = document.getElementById("confirm");
const cancelButton = document.getElementById("cancel");

function message(key, substitutions) {
  return messenger.i18n.getMessage(key, substitutions) || key;
}

function formatNumber(value) {
  return new Intl.NumberFormat(messenger.i18n.getUILanguage()).format(value);
}

function localize() {
  for (const node of document.querySelectorAll("[data-i18n]")) {
    const text = messenger.i18n.getMessage(node.dataset.i18n);
    if (text) {
      node.textContent = text;
    }
  }
}

function setStatus(text) {
  statusNode.textContent = text;
  statusNode.hidden = false;
}

function showError(error) {
  errorNode.textContent = error?.message || String(error);
  errorNode.hidden = false;
}

function clearError() {
  errorNode.hidden = true;
  errorNode.textContent = "";
}

async function send(command) {
  const response = await messenger.runtime.sendMessage({ command });
  if (!response || !response.ok) {
    const error = new Error(response?.error || message("unknownError"));
    error.code = response?.code || null;
    throw error;
  }
  return response;
}

/** Builds one row: account name on the left, value on the right. */
function makeRow(name, value, isError = false) {
  const row = document.createElement("li");
  if (isError) {
    row.classList.add("error");
  }

  const nameNode = document.createElement("span");
  nameNode.className = "name";
  nameNode.textContent = name;

  const valueNode = document.createElement("span");
  valueNode.className = "count";
  valueNode.textContent = value;

  row.append(nameNode, valueNode);
  return row;
}

function renderAccounts(accounts) {
  accountsNode.replaceChildren();

  for (const account of accounts) {
    const failed = Boolean(account.error);
    accountsNode.append(
      makeRow(
        account.accountName,
        failed ? message("stateError") : formatNumber(account.count),
        failed
      )
    );
  }

  accountsNode.hidden = accounts.length === 0;
}

function renderResults(results, container = resultsNode) {
  // Accounts without deletions are only noise; errors always stay visible.
  const relevant = results.filter((result) => result.error || result.deleted > 0);

  container.replaceChildren();

  for (const result of relevant) {
    const failed = Boolean(result.error);
    container.append(
      makeRow(
        result.accountName,
        failed
          ? message("resultFailed", [result.error])
          : message("resultDeleted", [formatNumber(result.deleted)]),
        failed
      )
    );
  }

  container.hidden = relevant.length === 0;
  return relevant.length;
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat(messenger.i18n.getUILanguage(), {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

function renderLastRun(run) {
  lastRunNode.hidden = true;
  if (!run) {
    return;
  }

  if (renderResults(run.results, lastResultsNode) === 0) {
    return;
  }

  lastRunLabel.textContent = message("lastRun", [formatTime(run.finishedAt)]);
  lastRunNode.hidden = false;
}

function setBusy(busy) {
  confirmButton.disabled = busy;
  cancelButton.disabled = busy;
}

async function start() {
  localize();

  try {
    const { accounts, lastRun } = await send("scan");
    renderAccounts(accounts);

    const total = accounts.reduce((sum, account) => sum + (account.count || 0), 0);

    if (total === 0) {
      setStatus(message("nothingToEmpty"));
      accountsNode.hidden = true;
      renderLastRun(lastRun);
      return;
    }

    setStatus(message("summary", [formatNumber(accounts.length), formatNumber(total)]));
    noticeNode.hidden = false;
    actionsNode.hidden = false;
    confirmButton.focus();
  } catch (error) {
    if (error.code === "busy") {
      setStatus(message("busy"));
      return;
    }
    setStatus(message("scanFailed"));
    showError(error);
  }
}

confirmButton.addEventListener("click", async () => {
  clearError();
  setBusy(true);
  actionsNode.hidden = true;
  noticeNode.hidden = true;
  accountsNode.hidden = true;
  setStatus(message("running"));

  try {
    const { results } = await send("emptyAll");
    renderResults(results);
    setStatus(message("doneHeading"));
  } catch (error) {
    if (error.code === "busy") {
      setStatus(message("busy"));
      return;
    }
    setStatus(message("emptyFailed"));
    showError(error);
  } finally {
    setBusy(false);
  }
});

cancelButton.addEventListener("click", () => window.close());

start();
