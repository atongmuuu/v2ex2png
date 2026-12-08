"use strict";

(() => {
  const topicReader = globalThis.V2EXShareTopic;
  const renderer = globalThis.V2EXSharePNG;
  const runtime = (globalThis.browser ?? globalThis.chrome)?.runtime;
  const style = `
    :host { color-scheme: light; font: 14px/1.5 system-ui, "Microsoft YaHei", "PingFang SC", sans-serif; }
    :host([data-in-toolbar="v2next"]) { display: inline-flex; flex: 0 0 auto; align-self: center; margin-inline-start: auto; float: inline-end; margin-inline-end: 8px; }
    :host([data-in-toolbar="native"]) { display: inline-flex; align-items: center; margin-inline-start: 6px; vertical-align: middle; }
    *, *::before, *::after { box-sizing: border-box; }
    button, a { -webkit-tap-highlight-color: transparent; }
    button, .download { font: inherit; font-weight: 600; cursor: pointer; }
    button { border-radius: 8px; padding: 8px 13px; background: #f7faf7; color: #24473b; border: 1px solid #cddbd1; }
    button:hover:not(:disabled), .download:hover { filter: brightness(.95); }
    button:disabled { opacity: .54; cursor: default; }
    .primary, .download { border: 1px solid #215749; background: #215749; color: #fff; }
    .trigger { display: inline-flex; align-items: center; gap: 4px; margin: 5px 0; padding: 4px 9px; font-size: 12px; line-height: 1.35; white-space: nowrap; color: #18557a; background: #eef6fc; border-color: #c4dbed; border-radius: 6px; }
    .trigger-icon { font-size: 14px; line-height: 1; }
    :host([data-in-toolbar="native"]) .trigger { margin: 0; padding: 1px 6px; line-height: 1.25; color: #18557a; background: #e6f2fc; border-color: #b9d5ea; }
    :host([data-in-toolbar="native"]) .trigger:hover { background: #d5eafa; border-color: #a2c7e3; }
    :host([data-in-toolbar="native"]) .trigger-icon { font-size: 12px; }
    dialog { color: #24332d; background: #fafbf8; border: 1px solid #d6e0d8; border-radius: 16px; padding: 0; overflow: hidden; width: min(calc(var(--post-width, 760px) + 42px), calc(100vw - 24px)); max-height: min(850px, calc(100vh - 28px)); max-height: min(850px, calc(100dvh - 28px)); box-shadow: 0 22px 70px #102b2860; }
    dialog[open] { display: flex; flex-direction: column; }
    dialog::backdrop { background: #142824a3; }
    [hidden] { display: none !important; }
    .panel-header, .panel-footer { display: flex; align-items: center; gap: 12px; padding: 13px 20px; background: #fff; flex-shrink: 0; }
    .panel-header { justify-content: space-between; border-bottom: 1px solid #dbe4db; }
    .panel-header h2 { font-size: 18px; margin: 0; font-weight: 700; }
    .panel-footer { justify-content: space-between; flex-wrap: wrap; border-top: 1px solid #dbe4db; }
    .footer-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-inline-start: auto; }
    .body { padding: 17px 20px; overflow: auto; min-height: 0; }
    .topic-title { font-size: clamp(17px, 4vw, 22px); line-height: 1.4; margin: 0 0 14px; overflow-wrap: anywhere; }
    .inclusion { margin: 0 0 17px; padding: 9px 12px; color: #24473b; background: #ecf5ee; border-radius: 7px; }
    .selection-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 14px; }
    .selection-header h4 { margin: 0; font-size: 15px; }
    .sort { display: inline-flex; gap: 3px; padding: 3px; background: #edf1ed; border-radius: 8px; }
    .sort button { border: 1px solid transparent; padding: 3px 8px; background: transparent; font-size: 12px; font-weight: 550; color: #43594d; border-radius: 5px; }
    .sort button[aria-pressed="true"] { border-color: #d0ddd3; background: #fff; color: #214c3c; font-weight: 700; }
    .help, .meta, .target { color: #55675d; }
    .help { margin: 7px 0 8px; }
    .meta, .target { font-size: 12px; }
    .target { margin: 0 0 3px; }
    .tree, .branch { padding: 0; margin: 0; list-style: none; overflow-wrap: anywhere; }
    .tree > li + li { border-top: 1px solid #e1e8df; margin-top: 5px; padding-top: 5px; }
    .branch { position: relative; margin-inline-start: var(--branch-indent, 22px); }
    .branch::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: calc(var(--branch-indent, 22px) / -2); width: 1px; background: #b9ccbd; }
    .branch[data-no-rail]::before { display: none; }
    .reply { display: grid; grid-template-columns: 26px minmax(0,1fr) auto; gap: 4px 8px; padding: 6px 0; }
    .avatar { width: 26px; height: 26px; display: grid; place-items: center; border-radius: 7px; background: #e1ece3; color: #215749; font-weight: 700; font-size: 12px; overflow: hidden; }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .reply-main { min-width: 0; }
    .byline { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 8px; min-height: 26px; margin-bottom: 3px; }
    .identity, .reply-stats { display: flex; align-items: center; gap: 4px 7px; }
    .identity { flex-wrap: wrap; min-width: 0; }
    .reply-stats { margin-inline-start: auto; }
    .op { padding: 1px 5px; border-radius: 4px; font-size: 11px; font-weight: 650; background: #e3eefb; color: #234f78; }
    .floor, .likes { display: inline-grid; place-items: center; min-width: 34px; height: 21px; padding: 0 6px; border-radius: 6px; font-size: 11px; font-weight: 650; line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .floor { background: #edf0eb; color: #40534a; }
    .likes { background: #fce3eb; color: #a62048; font-weight: 700; }
    .excerpt { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .pick { display: grid; place-items: start center; width: 25px; min-height: 28px; padding-top: 3px; cursor: pointer; }
    .pick input { width: 17px; height: 17px; margin: 0; accent-color: #215749; cursor: pointer; }
    .load { margin: 13px 0 0; }
    .message { margin: 0; color: #41564b; }
    .message[data-error] { color: #a12534; }
    .image-preview { background: ${renderer.paper}; }
    .preview-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
    .preview-scale { margin-inline-start: auto; font-variant-numeric: tabular-nums; }
    figure { margin: 0; }
    figure img, figure canvas { display: block; max-width: 100%; height: auto; }
    .download { display: inline-flex; align-items: center; border-radius: 8px; text-decoration: none; padding: 8px 13px; white-space: nowrap; }
    @media (pointer: coarse) { button, .download, .pick { min-height: 44px; } .pick { width: 44px; } }
    @media (max-width: 450px) { .panel-header, .panel-footer, .body { padding-inline: 12px; } }
  `;

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, className = "") {
    const node = el("button", text, className);
    node.type = "button";
    return node;
  }

  function attach(host) {
    const root = host.attachShadow({ mode: "open" });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(style);
      root.adoptedStyleSheets = [sheet];
    } catch {
      root.append(el("style", style));
    }
    return root;
  }

  function excerpt(blocks) {
    return blocks.map(block => {
      if (block.kind === "image") return block.alt ? `[图片] ${block.alt}` : "[图片]";
      return block.runs?.map(run => run.text).join("") ?? "";
    }).filter(Boolean).join("\n");
  }

  function openPanel(topic, initialHref, opener) {
    const existing = document.querySelector("v2ex-share-dialog");
    if (existing) return;
    const host = el("v2ex-share-dialog");
    const root = attach(host);
    const dialog = el("dialog");
    const postWidth = Math.round(topic.titleElement.closest(".post-wrapper, .box, .topic")?.getBoundingClientRect().width || 760);
    const exportWidth = Math.max(480, postWidth, Math.min(1200, postWidth + 144));
    dialog.style.setProperty("--post-width", `${exportWidth}px`);
    dialog.setAttribute("aria-labelledby", "v2ex-share-title");
    const header = el("div", "", "panel-header");
    const heading = el("h2", "分享图片");
    heading.id = "v2ex-share-title";
    const close = button("关闭");
    header.append(heading, close);

    const editor = el("div", "", "body");
    const topicTitle = el("h3", topic.title, "topic-title");
    const inclusion = el("p", "", "inclusion");
    inclusion.append(el("strong", "完整主帖正文会自动放进图片"), "，同时保留标题、配图和楼主附言。你只需要选择要一起分享的评论。");
    const selectionHeader = el("div", "", "selection-header");
    const sort = el("div", "", "sort");
    sort.setAttribute("role", "group");
    sort.setAttribute("aria-label", "评论排序");
    const hot = button("最热");
    const floorOrder = button("按楼层");
    hot.dataset.sort = "hot";
    floorOrder.dataset.sort = "floor";
    sort.append(hot, floorOrder);
    selectionHeader.append(el("h4", "选择要分享的评论"), sort);
    const help = el("p", "勾选某条评论，会同时选中它的回复。取消勾选会移除这条评论及其回复。", "help");
    const count = el("p", "", "meta");
    count.setAttribute("aria-live", "polite");
    const tree = el("ul", "", "tree");
    tree.setAttribute("role", "list");
    const load = button("加载更多回复", "load");
    editor.append(topicTitle, inclusion, selectionHeader, help, count, tree, load);
    const preview = el("div", "", "body image-preview");
    preview.hidden = true;
    const previewActions = el("div", "", "preview-actions");
    const topSave = el("a", "保存 PNG", "download");
    const scaleLabel = el("span", "", "meta preview-scale");
    scaleLabel.setAttribute("aria-live", "polite");
    previewActions.append(topSave, scaleLabel);
    const figure = el("figure");
    preview.append(previewActions, figure);
    const footer = el("div", "", "panel-footer");
    const status = el("p", "", "message");
    status.setAttribute("role", "status");
    const footerActions = el("div", "", "footer-actions");
    const bottomSave = el("a", "保存 PNG", "download");
    bottomSave.hidden = true;
    const generate = button("预览成图", "primary");
    footerActions.append(bottomSave, generate);
    footer.append(status, footerActions);
    dialog.append(header, editor, preview, footer);
    root.append(dialog);
    document.body.append(host);

    const replyMap = new Map();
    const seenPages = new Set();
    const pages = new Map();
    const selected = new Set();
    const branchChoices = new Map();
    const boxes = new Map();
    const controller = new AbortController();
    let objectUrl;
    let replies = [];
    let groups = new Map();
    let total = 0;
    let busy = false;
    let showingPreview = false;
    let sortMode = "hot";

    function updatePreviewScale() {
      const visual = figure.firstElementChild;
      if (!visual) return;
      const width = visual.naturalWidth ?? visual.width;
      const height = visual.naturalHeight ?? visual.height;
      const displayed = visual.getBoundingClientRect().width;
      if (!width || !height || !displayed) return;
      scaleLabel.textContent = `预览 ${Math.round(displayed / width * 100)}% · PNG ${width} × ${height} px`;
    }

    const previewResize = new ResizeObserver(updatePreviewScale);
    const treeResize = new ResizeObserver(updateBranchIndent);
    treeResize.observe(tree);

    function updateBranchIndent() {
      if (!tree.clientWidth) return;
      const width = tree.clientWidth;
      for (const branch of tree.querySelectorAll(".branch")) {
        const depth = Number(branch.dataset.depth);
        const indent = topicReader.replyIndent(depth, width) - topicReader.replyIndent(depth - 1, width);
        branch.style.setProperty("--branch-indent", `${indent}px`);
        branch.toggleAttribute("data-no-rail", indent < 3);
        for (const item of branch.children) {
          const note = item.firstElementChild.querySelector(".compact-target");
          if (note) note.hidden = indent >= 6;
        }
      }
    }

    function message(value = "", error = false) {
      status.textContent = value;
      status.toggleAttribute("data-error", error);
    }

    function updateCount() {
      count.textContent = replies.length ? `已勾选 ${selected.size} 条 · 已加载 ${replies.length} 条${total > replies.length ? ` · 共 ${total} 条` : ""}` : "暂无可勾选的回复";
    }

    function setBranch(floor, checked) {
      if (checked) selected.add(floor);
      else selected.delete(floor);
      const input = boxes.get(floor);
      if (input) input.checked = checked;
      branchChoices.delete(floor);
      for (const reply of groups.get(floor) ?? []) setBranch(reply.floor, checked);
    }

    function renderReply(reply, depth) {
      const item = el("li");
      const row = el("article", "", "reply");
      const avatar = el("span", (Array.from(reply.author)[0] ?? "?").toUpperCase(), "avatar");
      avatar.setAttribute("aria-hidden", "true");
      if (reply.avatar) {
        const image = el("img");
        image.alt = "";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("load", () => avatar.replaceChildren(image), { once: true });
        // Keep the monogram visible until the actual image finishes loading.
        image.src = reply.avatar;
      }
      const body = el("div", "", "reply-main");
      const byline = el("div", "", "byline");
      const identity = el("div", "", "identity");
      const stats = el("div", "", "reply-stats");
      identity.append(el("strong", reply.author || "未知用户"));
      if (reply.author && reply.author.toLowerCase() === topic.author.toLowerCase()) {
        const badge = el("span", "OP", "op");
        badge.setAttribute("aria-label", "楼主");
        identity.append(badge);
      }
      if (reply.time) identity.append(el("span", reply.time, "meta"));
      if (reply.likes) {
        const likes = el("span", `♥ ${reply.likes}`, "likes");
        likes.setAttribute("aria-label", `${reply.likes} 个赞`);
        stats.append(likes);
      }
      stats.append(el("span", `#${reply.floor}`, "floor"));
      byline.append(identity, stats);
      body.append(byline);
      const reference = reply.parent ?? reply.missingFloor;
      if (reference) {
        const prefix = reply.inferred ? "可能回复" : "回复";
        const note = el("p", `${prefix} #${reference}${depth ? "" : "（该楼未加载）"}`, depth ? "target compact-target" : "target");
        note.hidden = Boolean(depth);
        body.append(note);
      }
      body.append(el("p", excerpt(reply.blocks), "excerpt"));
      const label = el("label", "", "pick");
      const checkbox = el("input");
      checkbox.type = "checkbox";
      checkbox.checked = selected.has(reply.floor);
      checkbox.setAttribute("aria-label", `勾选 #${reply.floor} ${reply.author} 的回复`);
      checkbox.addEventListener("change", () => {
        setBranch(reply.floor, checkbox.checked);
        branchChoices.set(reply.floor, checkbox.checked);
        updateCount();
      });
      boxes.set(reply.floor, checkbox);
      label.append(checkbox);
      row.append(avatar, body, label);
      item.append(row);
      const children = groups.get(reply.floor);
      if (children) {
        const branch = el("ul", "", "branch");
        branch.dataset.depth = String(depth + 1);
        branch.setAttribute("role", "list");
        branch.append(...children.map(child => renderReply(child, depth + 1)));
        item.append(branch);
      }
      return item;
    }

    function addPage(doc, href, sourceTopic) {
      const info = topicReader.pageInfo(doc, href, sourceTopic);
      seenPages.add(info.current);
      for (const [number, url] of info.links) pages.set(number, url);
      for (const reply of topicReader.readReplies(doc, href, sourceTopic)) replyMap.set(reply.floor, reply);
      total = Math.max(total, info.total, replyMap.size);
      replies = topicReader.thread(replyMap.values());
      const inherited = new Map();
      selected.clear();
      for (const reply of replies) {
        const checked = branchChoices.get(reply.floor) ?? inherited.get(reply.parent) ?? false;
        inherited.set(reply.floor, checked);
        if (checked) selected.add(reply.floor);
      }
      load.hidden = !nextPage();
      help.hidden = !replies.length;
      sort.hidden = !replies.length;
      renderTree();
      updateCount();
    }

    function orderedReplies(items) {
      return sortMode === "hot" ? [...items].sort((a, b) => b.likes - a.likes || a.floor - b.floor) : items;
    }

    function renderTree() {
      groups = topicReader.group(orderedReplies(replies));
      boxes.clear();
      tree.replaceChildren(...(groups.get(null) ?? []).map(reply => renderReply(reply, 0)));
      updateBranchIndent();
      hot.setAttribute("aria-pressed", String(sortMode === "hot"));
      floorOrder.setAttribute("aria-pressed", String(sortMode === "floor"));
    }

    sort.addEventListener("click", event => {
      const mode = event.target.closest("button")?.dataset.sort;
      if (!mode || mode === sortMode) return;
      sortMode = mode;
      renderTree();
    });

    function nextPage() {
      return [...pages].filter(([number]) => !seenPages.has(number)).sort((a, b) => a[0] - b[0])[0];
    }

    function setBusy(value) {
      busy = value;
      load.disabled = value;
      generate.disabled = value;
      hot.disabled = value;
      floorOrder.disabled = value;
      tree.inert = value;
    }

    function releasePreview() {
      previewResize.disconnect();
      figure.replaceChildren();
      scaleLabel.textContent = "";
      topSave.removeAttribute("href");
      bottomSave.removeAttribute("href");
      bottomSave.hidden = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = undefined;
    }

    async function fetchPage(url) {
      const abortRequest = new AbortController();
      const timeout = setTimeout(() => abortRequest.abort(), 15000);
      const cancel = () => abortRequest.abort();
      controller.signal.addEventListener("abort", cancel, { once: true });
      try {
        const response = await fetch(url, { credentials: "same-origin", redirect: "error", signal: abortRequest.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const doc = new DOMParser().parseFromString(await response.text(), "text/html");
        const original = topicReader.readTopic(doc, url);
        if (!original) throw new Error("未能读取原帖");
        return { doc, original };
      } finally {
        clearTimeout(timeout);
        controller.signal.removeEventListener("abort", cancel);
      }
    }

    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      controller.abort();
      treeResize.disconnect();
      releasePreview();
      host.remove();
      opener?.focus();
    }, { once: true });

    load.addEventListener("click", async () => {
      if (busy) return;
      const next = nextPage();
      if (!next) return;
      const [number, url] = next;
      setBusy(true);
      message(`正在加载第 ${number} 页回复…`);
      try {
        const { doc, original } = await fetchPage(url);
        if (!topicReader.readReplies(doc, url, original).length) throw new Error("页面没有可读取的回复");
        addPage(doc, url, original);
        message();
      } catch {
        if (!controller.signal.aborted) message(`第 ${number} 页加载失败，可以重试。`, true);
      } finally {
        if (!controller.signal.aborted) {
          setBusy(false);
          if (load.hidden) generate.focus();
        }
      }
    });

    generate.addEventListener("click", async () => {
      if (busy) return;
      if (showingPreview) {
        showingPreview = false;
        releasePreview();
        preview.hidden = true;
        editor.hidden = false;
        generate.textContent = "预览成图";
        message();
        return;
      }
      setBusy(true);
      message("正在生成预览…");
      try {
        const repliesToShare = orderedReplies(replies.filter(reply => selected.has(reply.floor)));
        const blob = await renderer.generate(topic, repliesToShare, total, exportWidth, message, controller.signal);
        controller.signal.throwIfAborted();
        objectUrl = URL.createObjectURL(blob);
        for (const link of [topSave, bottomSave]) {
          link.href = objectUrl;
          link.download = `v2ex-${topic.id}.png`;
        }
        const image = el("img");
        image.alt = `V2EX 分享图：${topic.title}`;
        image.addEventListener("load", updatePreviewScale, { once: true });
        image.addEventListener("error", async () => {
          try {
            const bitmap = await createImageBitmap(blob);
            if (!image.isConnected) {
              bitmap.close();
              return;
            }
            const canvas = el("canvas");
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            canvas.setAttribute("role", "img");
            canvas.setAttribute("aria-label", image.alt);
            canvas.getContext("2d").drawImage(bitmap, 0, 0);
            bitmap.close();
            image.replaceWith(canvas);
            previewResize.disconnect();
            previewResize.observe(canvas);
            updatePreviewScale();
          } catch {
            image.replaceWith(el("p", "浏览器未能显示预览，可保存 PNG 查看。", "meta"));
          }
        }, { once: true });
        image.src = objectUrl;
        figure.append(image);
        previewResize.observe(image);
        showingPreview = true;
        editor.hidden = true;
        preview.hidden = false;
        preview.scrollTop = 0;
        bottomSave.hidden = false;
        generate.textContent = "返回勾选";
        message(`PNG 长图已生成${repliesToShare.length ? ` · ${repliesToShare.length} 条评论` : " · 完整主帖"}`);
      } catch (error) {
        releasePreview();
        if (!controller.signal.aborted) message(error?.message || "生成图片失败，请重试。", true);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    });

    addPage(document, initialHref, topic);
    dialog.showModal();
    close.focus();
    if (topic.enhanced) {
      setBusy(true);
      message("正在读取原帖回复…");
      fetchPage(initialHref).then(({ doc, original }) => {
        if (controller.signal.aborted) return;
        topic = original;
        addPage(doc, initialHref, original);
        message();
      }).catch(() => {
        if (!controller.signal.aborted) message("原帖读取失败。可分享当前页面已显示的内容。", true);
      }).finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    }
  }

  let installedTitle;
  let triggerHost;
  let triggerButton;

  function openCurrent(opener) {
    const topic = topicReader.readTopic(document, location.href);
    if (!topic) return false;
    const href = new URL(location.href);
    const target = href.pathname === `/t/${topic.id}` || href.pathname === `/t/${topic.id}/` ? href : new URL(topic.url);
    target.hash = "";
    openPanel(topic, target.href, opener);
    return true;
  }

  function install() {
    const topic = topicReader.findTopic(document, location.href);
    if (topic?.title === installedTitle && triggerHost?.isConnected) return;
    triggerHost?.remove();
    if (!topic) {
      installedTitle = undefined;
      triggerHost = undefined;
      triggerButton = undefined;
      return;
    }
    const host = el("v2ex-share-trigger");
    const root = attach(host);
    const trigger = button("分享图片", "trigger");
    const triggerIcon = el("span", "↗", "trigger-icon");
    triggerIcon.setAttribute("aria-hidden", "true");
    trigger.prepend(triggerIcon);
    root.append(trigger);
    const enhancedToolbar = topic.enhanced && topic.topic.querySelector(":scope > .toolbar");
    const nativeToolbar = topic.topic.querySelector(":scope > .topic_buttons");
    if (enhancedToolbar) {
      host.dataset.inToolbar = "v2next";
      enhancedToolbar.append(host);
    } else if (nativeToolbar) {
      host.dataset.inToolbar = "native";
      const thank = nativeToolbar.querySelector("#topic_thank");
      const actions = nativeToolbar.querySelectorAll(":scope > .tb, :scope > .fl > .tb");
      const anchor = thank ?? actions[actions.length - 1];
      if (anchor) anchor.after(host);
      else nativeToolbar.append(host);
    } else {
      topic.title.insertAdjacentElement("afterend", host);
    }
    installedTitle = topic.title;
    triggerHost = host;
    triggerButton = trigger;
    trigger.addEventListener("click", () => openCurrent(trigger));
  }

  install();
  let pending = false;
  const changes = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      install();
    });
  });
  changes.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "style"] });
  addEventListener("popstate", install);
  runtime?.onMessage.addListener((message, _sender, respond) => {
    if (message?.type === "v2ex-share:open") respond({ opened: openCurrent(triggerButton) });
  });
})();
