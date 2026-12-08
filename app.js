const form = document.getElementById("chatForm");
const promptBox = document.getElementById("prompt");
const messagesEl = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const sendBtn = document.getElementById("send");
const historyEl = document.getElementById("history");
const sidebar = document.querySelector(".sidebar");

let messages = [];
let chats = [];

function addMessage(role, content) {
  welcome.hidden = true;
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "Я" : "B";
  const body = document.createElement("div");
  body.className = "message-content";
  body.textContent = content;
  row.append(avatar, body);
  messagesEl.append(row);
  document.getElementById("chatArea").scrollTop = document.getElementById("chatArea").scrollHeight;
  return body;
}

function renderHistory() {
  historyEl.replaceChildren();
  chats.forEach((chat, index) => {
    const btn = document.createElement("button");
    btn.className = "history-item";
    btn.textContent = chat.title;
    btn.title = chat.title;
    btn.addEventListener("click", () => loadChat(index));
    historyEl.append(btn);
  });
}

function saveCurrentChat() {
  if (!messages.length) return;
  const title = (messages.find(m => m.role === "user")?.content || "Новый чат").slice(0, 34);
  chats.unshift({ title, messages: [...messages] });
  chats = chats.slice(0, 15);
  renderHistory();
}

function loadChat(index) {
  messages = [...chats[index].messages];
  messagesEl.replaceChildren();
  welcome.hidden = true;
  messages.forEach(m => addMessage(m.role, m.content));
  sidebar.classList.remove("open");
}

function newChat() {
  saveCurrentChat();
  messages = [];
  messagesEl.replaceChildren();
  welcome.hidden = false;
  promptBox.focus();
}

async function sendMessage(text) {
  const content = text.trim();
  if (!content || sendBtn.disabled) return;
  messages.push({ role: "user", content });
  addMessage("user", content);
  promptBox.value = "";
  promptBox.style.height = "auto";
  sendBtn.disabled = true;
  const waiting = addMessage("assistant", "BoostAi думает…");
  waiting.classList.add("typing");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка сервера");
    waiting.classList.remove("typing");
    waiting.textContent = data.reply;
    messages.push({ role: "assistant", content: data.reply });
  } catch (error) {
    waiting.classList.remove("typing");
    waiting.textContent = `Не удалось ответить: ${error.message}`;
    messages.pop();
  } finally {
    sendBtn.disabled = false;
    promptBox.focus();
    document.getElementById("chatArea").scrollTop = document.getElementById("chatArea").scrollHeight;
  }
}

form.addEventListener("submit", e => {
  e.preventDefault();
  sendMessage(promptBox.value);
});
promptBox.addEventListener("input", () => {
  promptBox.style.height = "auto";
  promptBox.style.height = `${Math.min(promptBox.scrollHeight, 150)}px`;
});
promptBox.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});
document.getElementById("newChat").addEventListener("click", newChat);
document.getElementById("clearChat").addEventListener("click", () => {
  messages = [];
  messagesEl.replaceChildren();
  welcome.hidden = false;
});
document.getElementById("mobileMenu").addEventListener("click", () => sidebar.classList.toggle("open"));
document.querySelectorAll(".suggestion").forEach(btn => btn.addEventListener("click", () => sendMessage(btn.dataset.prompt)));
