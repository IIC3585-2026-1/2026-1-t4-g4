const STORAGE_KEY = "split-grupo4-state";
const THEME_KEY = "split-grupo4-theme";

const defaultState = {
  people: [
    { id: crypto.randomUUID(), name: "Ana" },
    { id: crypto.randomUUID(), name: "Benja" },
    { id: crypto.randomUUID(), name: "Cata" }
  ],
  expenses: []
};

let appState = loadState();
let installPrompt = null;

const $ = selector => document.querySelector(selector);
const currency = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0
});

const elements = {
  peopleForm: $("#peopleForm"),
  personName: $("#personName"),
  peopleList: $("#peopleList"),
  expenseForm: $("#expenseForm"),
  expenseTitle: $("#expenseTitle"),
  expenseAmount: $("#expenseAmount"),
  paidBy: $("#paidBy"),
  participantsList: $("#participantsList"),
  expenseList: $("#expenseList"),
  settlementList: $("#settlementList"),
  totalAmount: $("#totalAmount"),
  peopleCount: $("#peopleCount"),
  expenseCount: $("#expenseCount"),
  onlineStatus: $("#onlineStatus"),
  syncState: $("#syncState"),
  installButton: $("#installButton"),
  notifyButton: $("#notifyButton"),
  resetButton: $("#resetButton"),
  themeButton: $("#themeButton"),
  themeIcon: $("#themeIcon"),
  emptyTemplate: $("#emptyTemplate")
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(defaultState);
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  elements.syncState.textContent = navigator.onLine ? "Guardado local" : "Guardado offline";
}

function formatMoney(value) {
  return currency.format(Math.round(value));
}

function renderEmpty(target) {
  target.append(elements.emptyTemplate.content.firstElementChild.cloneNode(true));
}

function getPersonName(id) {
  return appState.people.find(person => person.id === id)?.name || "Sin nombre";
}

function renderPeople() {
  elements.peopleList.replaceChildren();
  elements.paidBy.replaceChildren();
  elements.participantsList.replaceChildren();

  if (appState.people.length === 0) {
    renderEmpty(elements.peopleList);
  }

  appState.people.forEach(person => {
    const personItem = document.createElement("li");
    personItem.className = "person-item";
    personItem.innerHTML = `<span>${person.name}</span>`;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Eliminar a ${person.name}`);
    removeButton.addEventListener("click", () => removePerson(person.id));
    personItem.append(removeButton);
    elements.peopleList.append(personItem);

    const option = document.createElement("option");
    option.value = person.id;
    option.textContent = person.name;
    elements.paidBy.append(option);

    const checkboxLabel = document.createElement("label");
    checkboxLabel.innerHTML = `
      <input type="checkbox" name="participants" value="${person.id}" checked>
      <span>${person.name}</span>
    `;
    elements.participantsList.append(checkboxLabel);
  });
}

function renderExpenses() {
  elements.expenseList.replaceChildren();

  if (appState.expenses.length === 0) {
    renderEmpty(elements.expenseList);
    return;
  }

  [...appState.expenses].reverse().forEach(expense => {
    const item = document.createElement("li");
    item.className = "expense-item";

    const participants = expense.participants.map(getPersonName).join(", ");
    item.innerHTML = `
      <div>
        <strong>${expense.title}</strong>
        <small>${getPersonName(expense.paidBy)} pago ${formatMoney(expense.amount)} · ${participants}</small>
      </div>
    `;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Eliminar gasto ${expense.title}`);
    removeButton.addEventListener("click", () => removeExpense(expense.id));
    item.append(removeButton);
    elements.expenseList.append(item);
  });
}

function calculateBalances() {
  const balances = new Map(appState.people.map(person => [person.id, 0]));

  appState.expenses.forEach(expense => {
    balances.set(expense.paidBy, (balances.get(expense.paidBy) || 0) + expense.amount);
    const share = expense.amount / expense.participants.length;
    expense.participants.forEach(personId => {
      balances.set(personId, (balances.get(personId) || 0) - share);
    });
  });

  return balances;
}

function calculateSettlements() {
  const balances = calculateBalances();
  const debtors = [];
  const creditors = [];

  balances.forEach((value, id) => {
    const rounded = Math.round(value);
    if (rounded < 0) debtors.push({ id, amount: Math.abs(rounded) });
    if (rounded > 0) creditors.push({ id, amount: rounded });
  });

  const settlements = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.min(debtor.amount, creditor.amount);

    settlements.push({ from: debtor.id, to: creditor.id, amount });
    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return settlements;
}

function renderSettlements() {
  elements.settlementList.replaceChildren();
  const settlements = calculateSettlements();

  if (settlements.length === 0) {
    const item = document.createElement("li");
    item.className = "empty-state";
    item.textContent = appState.expenses.length ? "Todo esta cuadrado." : "Agrega gastos para ver pagos sugeridos.";
    elements.settlementList.append(item);
    return;
  }

  settlements.forEach(settlement => {
    const item = document.createElement("li");
    item.className = "settlement-item";
    item.innerHTML = `
      <div>
        <strong>${getPersonName(settlement.from)} → ${getPersonName(settlement.to)}</strong>
        <small>Pago sugerido</small>
      </div>
      <strong>${formatMoney(settlement.amount)}</strong>
    `;
    elements.settlementList.append(item);
  });
}

function renderSummary() {
  const total = appState.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  elements.totalAmount.textContent = formatMoney(total);
  elements.peopleCount.textContent = String(appState.people.length);
  elements.expenseCount.textContent = String(appState.expenses.length);
  updateOnlineStatus();
}

function render() {
  saveState();
  renderPeople();
  renderExpenses();
  renderSettlements();
  renderSummary();
}

function addPerson(name) {
  appState.people.push({ id: crypto.randomUUID(), name });
  render();
}

function removePerson(id) {
  appState.people = appState.people.filter(person => person.id !== id);
  appState.expenses = appState.expenses.filter(expense => {
    return expense.paidBy !== id && !expense.participants.includes(id);
  });
  render();
}

function removeExpense(id) {
  appState.expenses = appState.expenses.filter(expense => expense.id !== id);
  render();
}

function updateOnlineStatus() {
  elements.onlineStatus.textContent = navigator.onLine
    ? "Online: recursos actualizados cuando hay red."
    : "Offline: puedes seguir usando los datos guardados.";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeIcon.textContent = theme === "dark" ? "☀" : "☾";
  localStorage.setItem(THEME_KEY, theme);
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  try {
    await navigator.serviceWorker.register("sw.js", { scope: "./" });
  } catch (error) {
    console.warn("No se pudo registrar el service worker", error);
  }
}

async function showDemoNotification() {
  if (!window.isSecureContext) {
    alert("Las notificaciones y service workers requieren HTTPS o localhost.");
    return;
  }

  if (!("serviceWorker" in navigator)) {
    alert("Este navegador no expone service workers en este contexto.");
    return;
  }

  if (!("Notification" in window)) {
    alert("Este navegador no expone la API de notificaciones en esta vista.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    alert("El permiso de notificaciones no fue concedido.");
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const settlements = calculateSettlements();
    const body = settlements[0]
      ? `${getPersonName(settlements[0].from)} le debe ${formatMoney(settlements[0].amount)} a ${getPersonName(settlements[0].to)}.`
      : "No hay deudas pendientes en esta cuenta.";

    // Demo local: showNotification usa el registro del SW; el push real se maneja en sw.js.
    await registration.showNotification("Resumen Split Grupo 4", {
      body,
      icon: "icons/icon-192.png",
      badge: "icons/maskable-512.png",
      tag: "split-grupo4-demo"
    });
  } catch (error) {
    console.error("No se pudo mostrar la notificacion", error);
    alert("No se pudo mostrar la notificacion. Revisa permisos del sitio y del sistema.");
  }
}

elements.peopleForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = elements.personName.value.trim();
  if (!name) return;
  addPerson(name);
  elements.peopleForm.reset();
  elements.personName.focus();
});

elements.expenseForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = elements.expenseTitle.value.trim();
  const amount = Number(elements.expenseAmount.value);
  const paidBy = elements.paidBy.value;
  const participants = [...document.querySelectorAll("[name='participants']:checked")].map(input => input.value);

  if (!title || !amount || !paidBy || participants.length === 0) return;

  appState.expenses.push({
    id: crypto.randomUUID(),
    title,
    amount,
    paidBy,
    participants,
    createdAt: new Date().toISOString()
  });

  elements.expenseForm.reset();
  render();
});

elements.themeButton.addEventListener("click", () => {
  const current = document.documentElement.dataset.theme || "light";
  applyTheme(current === "dark" ? "light" : "dark");
});

elements.notifyButton.addEventListener("click", showDemoNotification);

elements.resetButton.addEventListener("click", () => {
  appState = structuredClone(defaultState);
  render();
});

window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  elements.installButton.hidden = false;
});

elements.installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  elements.installButton.hidden = true;
});

applyTheme(localStorage.getItem(THEME_KEY) || "light");
registerServiceWorker();
render();
