"use strict";

const storageKey = "cost-checker-expenses-v1";

function amountInKopecks(input) {
  const match = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const kopecks = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return kopecks > 0 ? kopecks : null;
}

function forMonth(entries, month) {
  return entries.filter((entry) => entry.date.slice(0, 7) === month)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function localDate(now) {
  const fields = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return fields.map((part) => String(part).padStart(2, "0")).join("-");
}

if (typeof document !== "undefined") {
  const el = (id) => document.getElementById(id);
  const money = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" });
  const form = el("expense");
  const amount = el("amount");
  const date = el("date");
  const month = el("month");
  const notice = el("notice");
  let entries = [];

  function save(message) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      notice.textContent = message;
    } catch {
      notice.textContent = "Хранилище недоступно. Изменения могут пропасть после закрытия страницы.";
    }
  }

  function render() {
    const visible = forMonth(entries, month.value);
    el("total").textContent = money.format(visible.reduce((sum, entry) => sum + entry.kopecks, 0) / 100);
    el("empty").hidden = visible.length > 0;
    el("entries").replaceChildren(...visible.map((entry) => {
      const row = document.createElement("li");
      const detail = document.createElement("span");
      detail.textContent = [entry.date.split("-").reverse().join("."), entry.category, money.format(entry.kopecks / 100)].join(" · ");
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete";
      remove.textContent = "Удалить";
      remove.setAttribute("aria-label", "Удалить расход " + detail.textContent);
      remove.addEventListener("click", () => {
        entries = entries.filter((item) => item !== entry);
        save("Расход удалён.");
        render();
        month.focus();
      });
      row.append(detail, remove);
      return row;
    }));
  }

  date.value = localDate(new Date());
  month.value = date.value.slice(0, 7);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(saved) || saved.some((entry) => !entry || typeof entry.date !== "string" ||
        typeof entry.category !== "string" || !Number.isInteger(entry.kopecks) || entry.kopecks <= 0)) {
      throw Error("Invalid expense data");
    }
    entries = saved;
  } catch {
    notice.textContent = "Не удалось прочитать сохранённые расходы.";
  }

  amount.addEventListener("input", () => amount.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const kopecks = amountInKopecks(amount.value);
    if (kopecks === null) {
      amount.setCustomValidity("Введите положительную сумму, например 249,90.");
      amount.reportValidity();
      return;
    }
    entries.push({ date: date.value, category: el("category").value, kopecks });
    month.value = date.value.slice(0, 7);
    save("Расход добавлен.");
    amount.value = "";
    amount.focus();
    render();
  });
  month.addEventListener("change", render);
  render();
}
