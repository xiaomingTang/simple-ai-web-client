const form = document.querySelector("#chat-form");
const input = document.querySelector("#input");
const send = document.querySelector("#send");
const messagesElement = document.querySelector("#messages");
const copyStatus = document.querySelector("#copy-status");
const messages = [];

function isAtBottom() {
  const page = document.scrollingElement;
  return page.scrollHeight - page.scrollTop - page.clientHeight <= 2;
}

function scrollToBottom() {
  const page = document.scrollingElement;
  page.scrollTop = page.scrollHeight;
}

function resizeInput() {
  const atBottom = isAtBottom();
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`;
  if (atBottom) scrollToBottom();
}

function actionButton(action, label, icon) {
  const button = document.createElement("button");
  button.className = `message-action ${action}-message`;
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.innerHTML = icon;
  return button;
}

function addMessage(role, content, className = role, messageIndex = -1) {
  document.querySelector(".empty")?.remove();
  const element = document.createElement("div");
  element.className = `message ${className}`;
  const contentElement = document.createElement("span");
  contentElement.className = "message-content";
  contentElement.textContent = content;
  element.append(contentElement);
  const actions = document.createElement("div");
  actions.className = "message-actions";
  const copy = actionButton("copy", "复制消息", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>');
  copy.hidden = role === "assistant";
  actions.append(copy);
  if (role === "user") {
    const edit = actionButton("edit", "编辑消息", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"></path></svg>');
    edit.dataset.index = String(messageIndex);
    actions.append(edit);
  }
  element.append(actions);
  messagesElement.append(element);
  scrollToBottom();
  return element;
}

messagesElement.addEventListener("click", async (event) => {
  const copy = event.target.closest(".copy-message");
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy.closest(".message").querySelector(".message-content").textContent);
      copyStatus.hidden = true;
      copy.title = "已复制";
      setTimeout(() => { copy.title = "复制消息"; }, 2000);
    } catch (error) {
      copyStatus.textContent = "复制失败，请检查剪贴板权限。";
      copyStatus.hidden = false;
      console.error("复制消息失败", error);
    }
    return;
  }

  const edit = event.target.closest(".edit-message");
  if (!edit || send.disabled) return;

  const index = Number(edit.dataset.index);
  input.value = edit.closest(".message").querySelector(".message-content").textContent;
  messages.splice(index);
  let current = edit.closest(".message");
  while (current) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }
  if (messages.length === 0) {
    messagesElement.innerHTML = '<div class="empty">你好！输入消息开始对话。</div>';
  }
  resizeInput();
  input.focus();
  scrollToBottom();
});

input.addEventListener("input", resizeInput);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || send.disabled) return;

  messages.push({ role: "user", content });
  addMessage("user", content, "user", messages.length - 1);
  input.value = "";
  resizeInput();
  send.disabled = true;
  const pending = addMessage("assistant", "思考中…");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || "请求失败");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let assistantContent = "";
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const events = buffer.split("\n\n");
      buffer = events.pop() || "";

      for (const event of events) {
        const data = event.split("\n").find((line) => line.startsWith("data:"))?.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const chunk = JSON.parse(data);
        if (chunk.error) throw new Error(chunk.error);
        const atBottom = isAtBottom();
        assistantContent += chunk.content || "";
        pending.querySelector(".message-content").textContent = assistantContent;
        pending.querySelector(".copy-message").hidden = !assistantContent;
        if (atBottom) scrollToBottom();
      }
      if (done) break;
    }
    if (!assistantContent) throw new Error("AI 没有返回内容。");
    messages.push({ role: "assistant", content: assistantContent });
  } catch (error) {
    const atBottom = isAtBottom();
    pending.className = "message error";
    pending.querySelector(".message-content").textContent = error instanceof Error ? error.message : "请求失败";
    pending.querySelector(".message-actions").remove();
    if (atBottom) scrollToBottom();
    messages.pop();
  } finally {
    send.disabled = false;
    input.focus({ preventScroll: true });
  }
});
