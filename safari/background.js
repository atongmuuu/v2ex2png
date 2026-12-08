"use strict";

const runtime = (globalThis.browser ?? globalThis.chrome).runtime;
const imageTypes = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp", "image/x-icon", "image/vnd.microsoft.icon"]);
const maxImageSize = 12 * 1024 * 1024;

function isV2EX(url) {
  return url.protocol === "https:" && !url.port && !url.username && !url.password
    && (url.hostname === "v2ex.com" || url.hostname.endsWith(".v2ex.com"));
}

async function readImage(href, source) {
  const url = new URL(href);
  const page = new URL(source);
  if (!isV2EX(page) || !isV2EX(url)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url.href, { credentials: "omit", redirect: "error", signal: controller.signal });
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (!response.ok || !imageTypes.has(type) || Number(response.headers.get("content-length")) > maxImageSize) return null;
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > maxImageSize) return null;
        chunks.push(value);
      }
    } finally {
      controller.abort();
      reader.releaseLock();
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const strings = [];
    for (let i = 0; i < length; i += 8192) strings.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    return `data:${type};base64,${btoa(strings.join(""))}`;
  } finally {
    clearTimeout(timeout);
  }
}

runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== "v2ex-share:image" || typeof message.url !== "string" || !sender.url) return false;
  readImage(message.url, sender.url).then(reply, () => reply(null));
  return true;
});
