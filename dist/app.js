const demoKey = "cancha-control-demo-v1";
const slotHours = [16, 17, 18, 19, 20, 21, 22];
const courts = [
  { id: "futsal-1", name: "Futsal 1", sport: "futsal", label: "Futsal", price: 80, icon: "⚽", accent: "orange" },
  { id: "futsal-2", name: "Futsal 2", sport: "futsal", label: "Futsal", price: 80, icon: "⚽", accent: "orange" },
  { id: "voley-1", name: "Vóley 1", sport: "voley", label: "Vóley", price: 60, icon: "◉", accent: "blue" },
  { id: "voley-2", name: "Vóley 2", sport: "voley", label: "Vóley", price: 60, icon: "◉", accent: "blue" }
];

const todayIso = toIso(new Date());
let selectedSport = "all";
let selectedSlot = null;
let installPrompt = null;
let reservations = loadReservations();
let payments = loadPayments();

const publicView = document.querySelector("#publicView");
const adminView = document.querySelector("#adminView");
const publicNav = document.querySelector("#publicNav");
const adminNav = document.querySelector("#adminNav");
const datePicker = document.querySelector("#datePicker");
const courtsGrid = document.querySelector("#courtsGrid");
const availableCount = document.querySelector("#availableCount");
const bookingDialog = document.querySelector("#bookingDialog");
const bookingForm = document.querySelector("#bookingForm");
const manualDialog = document.querySelector("#manualDialog");
const manualForm = document.querySelector("#manualForm");
const toast = document.querySelector("#toast");

datePicker.value = todayIso;
document.querySelector("#manualDate").value = todayIso;

document.querySelectorAll(".segment").forEach((button) => {
  button.addEventListener("click", () => {
    selectedSport = button.dataset.sport;
    document.querySelectorAll(".segment").forEach((item) => item.classList.toggle("active", item === button));
    renderPublic();
  });
});

datePicker.addEventListener("change", () => {
  document.querySelector("#manualDate").value = datePicker.value;
  renderPublic();
  renderAdmin();
});

publicNav.addEventListener("click", () => switchView("public"));
adminNav.addEventListener("click", () => {
  switchView("admin");
  renderAdmin();
});

document.querySelector("#manualBookingButton").addEventListener("click", () => {
  populateManualForm();
  manualDialog.showModal();
});

document.querySelector("#enablePushButton").addEventListener("click", enableNotifications);
document.querySelector("#resetDemoButton").addEventListener("click", () => {
  localStorage.removeItem(demoKey);
  localStorage.removeItem(demoKey + "-payments");
  reservations = seedReservations();
  payments = seedPayments();
  saveData();
  renderPublic();
  renderAdmin();
  showToast("La demo fue restablecida.");
});

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedSlot) return;
  const fileInput = document.querySelector("#paymentProof");
  if (!fileInput.files.length) {
    showToast("Selecciona la captura de Yape para continuar.");
    return;
  }
  const court = courts.find((item) => item.id === selectedSlot.courtId);
  const reservation = {
    id: "r-" + Date.now(),
    code: "CC-" + Math.floor(1000 + Math.random() * 8999),
    courtId: selectedSlot.courtId,
    date: selectedSlot.date,
    start: selectedSlot.start,
    end: selectedSlot.end,
    name: document.querySelector("#playerName").value.trim(),
    email: document.querySelector("#playerEmail").value.trim(),
    origin: "web",
    status: "pending_validation",
    price: court.price,
    advanceRequired: Math.round(court.price * 0.4),
    paid: 0,
    proofName: fileInput.files[0].name,
    createdBy: "Jugador",
    createdAt: new Date().toISOString()
  };
  reservations.push(reservation);
  saveData();
  bookingDialog.close();
  bookingForm.reset();
  selectedSlot = null;
  renderPublic();
  renderAdmin();
  notifyUsers("Nuevo comprobante en " + court.name, reservation.name + " envió una captura.");
  showToast("Reserva " + reservation.code + " enviada. El local validará tu pago.");
});

manualForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const court = courts.find((item) => item.id === document.querySelector("#manualCourt").value);
  const date = document.querySelector("#manualDate").value;
  const start = document.querySelector("#manualStart").value;
  const end = String(Number(start.slice(0, 2)) + 1).padStart(2, "0") + ":00";
  if (hasConflict(court.id, date, start, end)) {
    showToast("Ese horario ya está ocupado.");
    return;
  }
  reservations.push({
    id: "r-" + Date.now(),
    code: "MAN-" + Math.floor(1000 + Math.random() * 8999),
    courtId: court.id,
    date,
    start,
    end,
    name: document.querySelector("#manualName").value.trim(),
    email: "",
    origin: "panel",
    status: "confirmed",
    price: court.price,
    advanceRequired: 0,
    paid: 0,
    proofName: "",
    createdBy: "Encargado",
    createdAt: new Date().toISOString()
  });
  saveData();
  manualDialog.close();
  manualForm.reset();
  document.querySelector("#manualDate").value = datePicker.value;
  renderPublic();
  renderAdmin();
  showToast("Reserva manual registrada.");
});

document.querySelector("#installButton").addEventListener("click", async () => {
  if (!installPrompt) {
    showToast("Desde el menú del navegador puedes agregar la web a la pantalla de inicio.");
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  document.querySelector("#installButton").hidden = true;
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  document.querySelector("#installButton").hidden = false;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

renderPublic();
renderAdmin();

function switchView(view) {
  const isPublic = view === "public";
  publicView.classList.toggle("active", isPublic);
  adminView.classList.toggle("active", !isPublic);
  publicNav.classList.toggle("active", isPublic);
  adminNav.classList.toggle("active", !isPublic);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPublic() {
  const date = datePicker.value || todayIso;
  const visibleCourts = courts.filter((court) => selectedSport === "all" || court.sport === selectedSport);
  let available = 0;
  courtsGrid.innerHTML = visibleCourts.map((court) => {
    const slots = slotHours.map((hour) => {
      const start = String(hour).padStart(2, "0") + ":00";
      const end = String(hour + 1).padStart(2, "0") + ":00";
      const reservation = findReservation(court.id, date, start);
      const state = reservation ? getPublicState(reservation.status) : "available";
      if (state === "available") available += 1;
      return renderPublicSlot(court, date, start, end, state);
    }).join("");
    return "<article class=\"court-card\">" +
      "<div class=\"court-card-head\"><div class=\"court-id\">" +
      "<span class=\"court-icon " + court.accent + "\">" + court.icon + "</span>" +
      "<div><h3 class=\"court-name\">" + court.name + "</h3><p class=\"court-type\">" + court.label + " · 1 hora</p></div>" +
      "</div><div class=\"court-price\">S/ " + court.price + "<small>por hora</small></div></div>" +
      "<div class=\"slots\">" + slots + "</div></article>";
  }).join("");
  availableCount.textContent = available;
  courtsGrid.querySelectorAll("[data-booking]").forEach((button) => {
    button.addEventListener("click", () => openBooking(button.dataset.court, button.dataset.date, button.dataset.start, button.dataset.end));
  });
}

function renderPublicSlot(court, date, start, end, state) {
  const reservation = findReservation(court.id, date, start);
  const labels = { available: "Reservar", pending: "Pendiente", confirmed: "Ocupado", "in-progress": "En curso" };
  const isAvailable = state === "available";
  const attributes = isAvailable ? "data-booking=\"true\" data-court=\"" + court.id + "\" data-date=\"" + date + "\" data-start=\"" + start + "\" data-end=\"" + end + "\"" : "disabled";
  return "<button class=\"slot " + (isAvailable ? "" : state) + " " + (isAvailable ? "" : "occupied") + "\" " + attributes +
    " aria-label=\"" + court.name + ", " + formatTime(start) + " a " + formatTime(end) + ", " + (labels[state] || "Ocupado") + "\">" +
    "<span class=\"slot-time\">" + formatTime(start) + "</span><span class=\"slot-status\">" + (labels[state] || "Ocupado") +
    (reservation && reservation.status === "pending_validation" ? " · Yape" : "") + "</span></button>";
}

function renderAdmin() {
  const date = datePicker.value || todayIso;
  const dayReservations = reservations.filter((reservation) => reservation.date === date && !["cancelled", "expired"].includes(reservation.status));
  const pending = dayReservations.filter((reservation) => reservation.status === "pending_validation");
  const inProgress = dayReservations.filter((reservation) => reservation.status === "in_progress");
  const collected = dayReservations.reduce((sum, reservation) => sum + Number(reservation.paid || 0), 0);
  document.querySelector("#adminDateLabel").textContent = formatDate(date);
  document.querySelector("#metricReservations").textContent = dayReservations.length;
  document.querySelector("#metricPending").textContent = pending.length;
  document.querySelector("#metricCollected").textContent = "S/ " + collected;
  document.querySelector("#metricInProgress").textContent = inProgress.length;
  document.querySelector("#agendaMeta").textContent = dayReservations.length + " turnos";
  document.querySelector("#pendingPill").textContent = pending.length;
  const agenda = dayReservations.sort((a, b) => a.start.localeCompare(b.start)).map(renderAgendaRow).join("");
  document.querySelector("#agendaList").innerHTML = agenda || "<div class=\"empty-state\">No hay reservas para este día.</div>";
  document.querySelector("#pendingList").innerHTML = pending.map(renderPendingItem).join("") || "<div class=\"empty-state\">Todo validado por ahora.</div>";
  document.querySelectorAll("[data-admin-action]").forEach((button) => {
    button.addEventListener("click", () => handleAdminAction(button.dataset.adminAction, button.dataset.id));
  });
  renderPayments();
}

function renderAgendaRow(reservation) {
  const court = courts.find((item) => item.id === reservation.courtId);
  const buttons = [];
  if (reservation.status === "pending_validation") {
    buttons.push("<button class=\"mini-button\" data-admin-action=\"confirm\" data-id=\"" + reservation.id + "\">Confirmar</button>");
    buttons.push("<button class=\"mini-button danger\" data-admin-action=\"reject\" data-id=\"" + reservation.id + "\">Rechazar</button>");
  }
  if (["confirmed", "in_progress"].includes(reservation.status)) {
    buttons.push("<button class=\"mini-button\" data-admin-action=\"extend\" data-id=\"" + reservation.id + "\">+ 1 hora</button>");
    buttons.push("<button class=\"mini-button\" data-admin-action=\"cash\" data-id=\"" + reservation.id + "\">Cobrar</button>");
  }
  if (reservation.status === "confirmed") buttons.push("<button class=\"mini-button\" data-admin-action=\"start\" data-id=\"" + reservation.id + "\">Iniciar</button>");
  return "<div class=\"agenda-row\">" +
    "<div class=\"agenda-time\">" + formatTime(reservation.start) + "<small>– " + formatTime(reservation.end) + "</small></div>" +
    "<div class=\"agenda-main\"><strong>" + escapeHtml(reservation.name) + " · " + court.name + "</strong>" +
    "<small>" + (reservation.origin === "web" ? "Reserva web" : "Reserva manual") + " · " + formatMoney(reservation.paid) + " pagado · " + formatMoney(Math.max(0, reservation.price - reservation.paid)) + " saldo</small>" +
    "<span class=\"status-badge " + statusClass(reservation.status) + "\">" + statusLabel(reservation.status) + "</span></div>" +
    "<div class=\"row-actions\">" + buttons.join("") + "</div></div>";
}

function renderPendingItem(reservation) {
  const court = courts.find((item) => item.id === reservation.courtId);
  return "<article class=\"pending-item\"><div class=\"pending-item-head\"><strong>" + escapeHtml(reservation.name) + "</strong><small>" + formatTime(reservation.start) + "</small></div>" +
    "<p>" + court.name + " · " + formatDate(reservation.date) + "<br>Archivo: " + escapeHtml(reservation.proofName || "captura pendiente") + "</p>" +
    "<div class=\"pending-actions\"><button class=\"mini-button\" data-admin-action=\"confirm\" data-id=\"" + reservation.id + "\">Validar</button>" +
    "<button class=\"mini-button danger\" data-admin-action=\"reject\" data-id=\"" + reservation.id + "\">Rechazar</button></div></article>";
}

function renderPayments() {
  const rows = payments.slice().reverse().slice(0, 8).map((payment) => "<tr><td><strong>" + payment.code + "</strong><small>" + payment.date + " · " + payment.time + "</small></td><td>" +
    escapeHtml(payment.name) + "</td><td>" + payment.method + "</td><td><strong>" + formatMoney(payment.amount) + "</strong></td><td>" + payment.registeredBy + "</td></tr>").join("");
  document.querySelector("#paymentsTable").innerHTML = rows || "<tr><td colspan=\"5\" class=\"empty-state\">No hay movimientos.</td></tr>";
}

function openBooking(courtId, date, start, end) {
  const court = courts.find((item) => item.id === courtId);
  selectedSlot = { courtId, date, start, end };
  document.querySelector("#dialogTitle").textContent = "Reservar " + court.name;
  document.querySelector("#dialogSummary").textContent = formatDate(date) + " · " + formatTime(start) + " a " + formatTime(end);
  document.querySelector("#dialogPrice").textContent = formatMoney(court.price);
  document.querySelector("#dialogAdvance").textContent = formatMoney(Math.round(court.price * 0.4));
  bookingDialog.showModal();
}

function populateManualForm() {
  document.querySelector("#manualCourt").innerHTML = courts.map((court) => "<option value=\"" + court.id + "\">" + court.name + " · " + court.label + "</option>").join("");
  document.querySelector("#manualStart").innerHTML = slotHours.map((hour) => {
    const start = String(hour).padStart(2, "0") + ":00";
    return "<option value=\"" + start + "\">" + formatTime(start) + "</option>";
  }).join("");
}

function handleAdminAction(action, id) {
  const reservation = reservations.find((item) => item.id === id);
  if (!reservation) return;
  const court = courts.find((item) => item.id === reservation.courtId);
  if (action === "confirm") {
    reservation.status = "confirmed";
    const advance = reservation.advanceRequired || Math.round(reservation.price * 0.4);
    if (reservation.paid === 0) {
      reservation.paid = advance;
      addPayment(reservation, advance, "Yape");
    }
    showToast("Reserva " + reservation.code + " confirmada.");
    notifyUsers("Reserva confirmada", reservation.name + " tiene " + court.name + " confirmado.");
  }
  if (action === "reject") {
    reservation.status = "cancelled";
    showToast("La reserva fue rechazada y el horario quedó libre.");
  }
  if (action === "start") {
    reservation.status = "in_progress";
    showToast("Turno iniciado. El cronómetro queda activo.");
  }
  if (action === "cash") {
    const amount = Number(window.prompt("Saldo actual: " + formatMoney(Math.max(0, reservation.price - reservation.paid)) + ". Monto recibido en efectivo:", Math.max(0, reservation.price - reservation.paid)));
    if (amount > 0) {
      reservation.paid += amount;
      addPayment(reservation, amount, "Efectivo");
      showToast("Se registró " + formatMoney(amount) + " en efectivo.");
    }
  }
  if (action === "extend") extendReservation(reservation);
  saveData();
  renderPublic();
  renderAdmin();
}

function extendReservation(reservation) {
  const nextStart = reservation.end;
  const nextEnd = String(Number(reservation.end.slice(0, 2)) + 1).padStart(2, "0") + ":00";
  if (hasConflict(reservation.courtId, reservation.date, nextStart, nextEnd, reservation.id)) {
    showToast("No se puede ampliar. La siguiente franja está ocupada.");
    return;
  }
  const court = courts.find((item) => item.id === reservation.courtId);
  reservation.end = nextEnd;
  reservation.price += court.price;
  showToast("Turno ampliado hasta las " + formatTime(nextEnd) + ".");
}

function findReservation(courtId, date, start) {
  return reservations.find((reservation) => reservation.courtId === courtId && reservation.date === date && !["cancelled", "expired"].includes(reservation.status) && start >= reservation.start && start < reservation.end);
}

function hasConflict(courtId, date, start, end, ignoredId = "") {
  return reservations.some((reservation) => {
    if (reservation.id === ignoredId || reservation.courtId !== courtId || reservation.date !== date) return false;
    if (["cancelled", "expired"].includes(reservation.status)) return false;
    return start < reservation.end && end > reservation.start;
  });
}

function getPublicState(status) {
  if (status === "pending_validation" || status === "apartada") return "pending";
  if (status === "in_progress") return "in-progress";
  if (status === "confirmed") return "confirmed";
  return "occupied";
}

function statusClass(status) {
  return { pending_validation: "pending", apartada: "pending", confirmed: "confirmed", in_progress: "in-progress", cancelled: "cancelled", completed: "completed" }[status] || "completed";
}

function statusLabel(status) {
  return { pending_validation: "Pendiente de validar", apartada: "Apartada", confirmed: "Confirmada", in_progress: "En curso", cancelled: "Cancelada", completed: "Finalizada" }[status] || status;
}

function addPayment(reservation, amount, method) {
  payments.push({ code: reservation.code, name: reservation.name, amount, method, date: formatDate(reservation.date), time: new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }), registeredBy: method === "Yape" ? "Sistema · validado" : "Encargado" });
}

function seedReservations() {
  return [
    { id: "seed-1", code: "CC-1204", courtId: "futsal-1", date: todayIso, start: "16:00", end: "17:00", name: "Luis Quispe", email: "luis@example.com", origin: "web", status: "in_progress", price: 80, advanceRequired: 32, paid: 32, proofName: "yape-luis.jpg", createdBy: "Encargado", createdAt: new Date().toISOString() },
    { id: "seed-2", code: "CC-1205", courtId: "futsal-1", date: todayIso, start: "18:00", end: "19:00", name: "Andrea Salas", email: "andrea@example.com", origin: "web", status: "confirmed", price: 80, advanceRequired: 32, paid: 32, proofName: "yape-andrea.jpg", createdBy: "Jugador", createdAt: new Date().toISOString() },
    { id: "seed-3", code: "CC-1206", courtId: "voley-1", date: todayIso, start: "19:00", end: "20:00", name: "María Torres", email: "maria@example.com", origin: "web", status: "pending_validation", price: 60, advanceRequired: 24, paid: 0, proofName: "captura-yape.png", createdBy: "Jugador", createdAt: new Date().toISOString() },
    { id: "seed-4", code: "MAN-8801", courtId: "futsal-2", date: todayIso, start: "20:00", end: "21:00", name: "Academia Norte", email: "", origin: "panel", status: "confirmed", price: 80, advanceRequired: 0, paid: 80, proofName: "", createdBy: "Encargado", createdAt: new Date().toISOString() }
  ];
}

function seedPayments() {
  return [
    { code: "CC-1204", name: "Luis Quispe", amount: 32, method: "Yape", date: formatDate(todayIso), time: "15:20", registeredBy: "Sistema · validado" },
    { code: "MAN-8801", name: "Academia Norte", amount: 80, method: "Efectivo", date: formatDate(todayIso), time: "19:52", registeredBy: "Encargado" }
  ];
}

function loadReservations() {
  try {
    const saved = JSON.parse(localStorage.getItem(demoKey));
    return Array.isArray(saved) ? saved : seedReservations();
  } catch { return seedReservations(); }
}

function loadPayments() {
  try {
    const saved = JSON.parse(localStorage.getItem(demoKey + "-payments"));
    return Array.isArray(saved) ? saved : seedPayments();
  } catch { return seedPayments(); }
}

function saveData() {
  localStorage.setItem(demoKey, JSON.stringify(reservations));
  localStorage.setItem(demoKey + "-payments", JSON.stringify(payments));
}

async function enableNotifications() {
  if (!("Notification" in window)) {
    showToast("Este navegador no permite notificaciones push.");
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    showToast("Alertas activadas en este dispositivo.");
    new Notification("Cancha Control", { body: "Recibirás avisos del local en este celular." });
  } else showToast("Las alertas siguen desactivadas en este dispositivo.");
}

function notifyUsers(title, body) {
  if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body });
}

function formatTime(time) {
  const parts = time.split(":").map(Number);
  const suffix = parts[0] >= 12 ? "p. m." : "a. m.";
  return (parts[0] % 12 || 12) + ":" + String(parts[1]).padStart(2, "0") + " " + suffix;
}

function formatDate(iso) {
  return new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "short" }).format(new Date(iso + "T12:00:00"));
}

function formatMoney(amount) { return "S/ " + Number(amount || 0).toFixed(0); }
function toIso(date) { return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0"); }
function escapeHtml(value) { return String(value || "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character])); }

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}
