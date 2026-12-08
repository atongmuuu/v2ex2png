"use strict";

const tabs = (globalThis.browser ?? globalThis.chrome).tabs;
const button = document.querySelector("button");
const status = document.querySelector("p");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.hidden = true;
  try {
    const [tab] = await tabs.query({ active: true, currentWindow: true });
    const result = await tabs.sendMessage(tab.id, { type: "v2ex-share:open" });
    if (result?.opened) window.close();
    else status.textContent = "请先打开一个 V2EX 帖子，等帖子标题出现后再试。";
  } catch {
    status.textContent = "请打开 V2EX 帖子并刷新一次。若仍未连接，请检查扩展的网站访问权限。";
  } finally {
    button.disabled = false;
    status.hidden = !status.textContent;
  }
});
