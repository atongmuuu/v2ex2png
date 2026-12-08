"use strict";

globalThis.V2EXShareTopic = (() => {
  const memberPattern = /\/member\/([^/?#]+)/;
  const articleTags = new Set(["ADDRESS", "ARTICLE", "ASIDE", "DD", "DIV", "DL", "DT", "FIGCAPTION", "FIGURE", "FOOTER", "P", "SECTION"]);
  const excluded = "script, style, template, iframe, svg, button, input, textarea, select, [hidden], [aria-hidden=true], .copy-btn, .copy-button";

  function text(node) {
    return node?.textContent?.trim() ?? "";
  }

  function webUrl(value, base) {
    if (!value) return "";
    try {
      const url = new URL(value, base);
      return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }

  function member(link) {
    return link?.getAttribute("href")?.match(memberPattern)?.[1] ?? "";
  }

  function imageSource(node, base) {
    return webUrl(node?.getAttribute("data-src") || node?.getAttribute("data-original") || node?.currentSrc || node?.getAttribute("src"), base);
  }

  function readBlocks(root, base) {
    const blocks = [];
    let runs = [];
    let kind = "paragraph";
    let quote = 0;

    function flush() {
      while (runs.length && !runs[0].text.trim()) runs.shift();
      while (runs.length && !runs.at(-1).text.trim()) runs.pop();
      if (runs.length) blocks.push({ kind, quote, runs });
      runs = [];
    }

    function append(value, style) {
      if (value) runs.push({ ...style, text: value });
    }

    function visit(node, style = {}) {
      if (node.nodeType === 3) {
        append(node.nodeValue.replace(/[\t\r\n ]+/g, " "), style);
        return;
      }
      if (node.nodeType !== 1 || node.matches(excluded)) return;
      const tag = node.tagName;
      const children = (nextStyle = style) => node.childNodes.forEach(child => visit(child, nextStyle));

      if (tag === "BR") append("\n", style);
      else if (tag === "IMG") {
        flush();
        blocks.push({ kind: "image", quote, url: imageSource(node, base), alt: node.getAttribute("alt") || "" });
      } else if (tag === "PRE") {
        flush();
        blocks.push({ kind: "code", quote, runs: [{ text: (node.querySelector("code") ?? node).textContent.replace(/\t/g, "    ") }] });
      } else if (tag === "BLOCKQUOTE") {
        flush();
        quote++;
        children();
        flush();
        quote--;
      } else if (tag === "HR") {
        flush();
        blocks.push({ kind: "rule", quote });
      } else if (tag === "UL" || tag === "OL") {
        flush();
        const start = Number(node.getAttribute("start")) || 1;
        [...node.children].filter(child => child.tagName === "LI").forEach((item, index) => {
          const before = blocks.length;
          item.childNodes.forEach(child => visit(child, style));
          flush();
          const first = blocks[before];
          const marker = { text: tag === "OL" ? `${start + index}. ` : "• " };
          if (first?.runs) first.runs.unshift(marker);
          else if (first) blocks.splice(before, 0, { kind, quote, runs: [marker] });
        });
      } else if (tag === "TR") {
        flush();
        [...node.children].forEach((cell, index) => {
          if (index) append("  |  ", {});
          visit(cell, style);
        });
        flush();
      } else if (articleTags.has(tag) || /^H[1-6]$/.test(tag)) {
        flush();
        const previous = kind;
        if (/^H[1-6]$/.test(tag)) kind = "heading";
        children();
        flush();
        kind = previous;
      } else if (tag === "A") {
        const href = webUrl(node.getAttribute("href"), base);
        children({ ...style, link: Boolean(href) });
        if (href && !member(node) && text(node) && !text(node).includes(href) && text(node) !== node.getAttribute("href")) {
          append(` 〔${href}〕`, { link: true });
        }
      } else {
        children({
          ...style,
          bold: style.bold || /^(B|STRONG|TH)$/.test(tag),
          italic: style.italic || /^(I|EM)$/.test(tag),
          mono: style.mono || tag === "CODE",
          strike: style.strike || /^(S|DEL|STRIKE)$/.test(tag),
          highlight: style.highlight || tag === "MARK"
        });
      }
    }

    root?.childNodes.forEach(node => visit(node));
    flush();
    return blocks;
  }

  function timeIn(parent, selectors) {
    const node = parent.querySelector(selectors);
    return node?.getAttribute("title") || node?.getAttribute("datetime") || text(node);
  }

  function findTopic(doc, href) {
    const visible = node => !doc.defaultView || node.getClientRects().length > 0;
    const enhanced = [...doc.querySelectorAll(".post-detail .post-wrapper > .header h1")].find(visible);
    const native = enhanced ? null : [...doc.querySelectorAll("#Main .header h1, #Main h1, .topic .header h1")].find(visible);
    const title = enhanced ?? native;
    if (!title || !text(title)) return null;
    const header = title.closest(".header") ?? title.parentElement;
    const enhancedId = enhanced && header.querySelector("[id^='topic_'][id$='_votes']")?.id.match(/^topic_(\d+)_votes$/)?.[1];
    const routeId = new URL(href).pathname.match(/^\/t\/(\d+)\/?$/)?.[1];
    const id = enhancedId || routeId;
    if (!id) return null;
    const topic = header.closest(".post-wrapper, .box, .topic") ?? header.parentElement;
    return { id, title, header, topic, enhanced: Boolean(enhanced) };
  }

  function readTopic(doc, href) {
    const identity = findTopic(doc, href);
    if (!identity) return null;
    const { id, title, header, topic, enhanced } = identity;
    const authorLink = header.querySelector(".gray a[href*='/member/'], strong a[href*='/member/'], a[href*='/member/']");
    const node = header.querySelector("a[href*='/go/']");
    const appendices = [...topic.querySelectorAll(".subtle, .topic_appendix")]
      .map(appendix => ({
        time: text(appendix.querySelector(".fade")),
        blocks: readBlocks(appendix.querySelector(".topic_content, .sub_content, .appendix_content"), href)
      })).filter(appendix => appendix.blocks.length);
    return {
      id, title: text(title), titleElement: title, enhanced: Boolean(enhanced), node: text(node), author: member(authorLink) || text(authorLink),
      time: timeIn(header, "time, .gray span[title], .ago[title], small span[title]"),
      url: new URL(`/t/${id}`, href).href,
      blocks: readBlocks([...topic.querySelectorAll(".topic_content, .topic-content")]
        .find(content => !content.closest(".subtle, .topic_appendix")), href), appendices
    };
  }

  function explicitTarget(body, marker, base) {
    const prefix = marker?.previousSibling;
    const gap = prefix?.nodeType === 3 ? prefix.textContent : "";
    const address = marker?.nextSibling;
    const immediate = address?.nodeType === 3 ? address.textContent : "";
    const start = body.textContent.trim();
    const author = member(marker) || start.match(/^@([a-z\d_-]+)/i)?.[1];
    const numbered = immediate.match(/^\s*#(\d+)\b/) ?? gap.match(/#(\d+)\s*@?$/)
      ?? start.match(/^(?:@[a-z\d_-]+\s+)?#(\d+)\b/i);
    if (numbered) return { floor: Number(numbered[1]), author };
    const permalink = [...body.querySelectorAll("a[href*='#r_']")].find(link => {
      const url = webUrl(link.getAttribute("href"), base);
      return url && new URL(url).pathname === new URL(base).pathname;
    });
    const id = permalink?.hash.match(/^#r_(\d+)$/)?.[1];
    if (id) return { id, author };
    return { author };
  }

  function readReplies(doc, href, topic) {
    const replies = [];
    const scope = topic?.enhanced ? topic.titleElement.closest(".post-detail") : doc;
    const bodies = scope.querySelectorAll(topic?.enhanced ? ".comment-wrapper .comment[data-floor] .reply_content" : "#Main .reply_content, .cell[id^='r_'] .reply_content");
    for (const body of bodies) {
      const row = body.closest(".comment[data-floor], [id^='r_'], .cell");
      const floor = Number(row?.dataset.floor || text(row?.querySelector(".no, .reply-no")).match(/\d+/)?.[0]);
      if (!Number.isSafeInteger(floor) || floor < 1) continue;
      const authorLink = row.querySelector("strong a[href*='/member/'], a[href*='/member/']");
      const marker = [...body.querySelectorAll("a[href*='/member/']")].find(link => {
        if (text(link).startsWith("@")) return true;
        const before = doc.createRange();
        before.selectNodeContents(body);
        before.setEndBefore(link);
        return /^\s*@\s*$/.test(before.toString());
      });
      const votes = [...row.querySelectorAll(".thank_area, .thanked, .heart, .small.fade, .Author-right .point")].find(node => !body.contains(node) && /\d/.test(text(node)) && !node.matches(".ago, .no"));
      const target = explicitTarget(body, marker, href);
      const v2nextParent = Number(row.parentElement?.closest(".comment[data-floor]")?.dataset.floor);
      if (topic?.enhanced && v2nextParent > 0 && !target.floor && !target.id) target.floor = v2nextParent;
      replies.push({
        id: row.id.match(/^r_(\d+)$/)?.[1], floor, author: member(authorLink) || text(authorLink),
        time: timeIn(row, ".ago, time, .reply-time"), avatar: imageSource(row.querySelector("img.avatar, .avatar img"), href),
        likes: Number(text(votes).match(/\d+/)?.[0] ?? 0), blocks: readBlocks(body, href),
        target
      });
    }
    return replies;
  }

  function pageInfo(doc, href, topic) {
    const source = new URL(href);
    const current = Number(source.searchParams.get("p")) || 1;
    const links = new Map();
    for (const link of doc.querySelectorAll("#Main a.page_normal[href], #Main a.page-current[href], #Main a[rel='next'][href], #Main a[href*='?p=']")) {
      const address = webUrl(link.getAttribute("href"), href);
      if (!address) continue;
      const url = new URL(address);
      const page = Number(url.searchParams.get("p"));
      if (url.origin !== source.origin || url.pathname.replace(/\/$/, "") !== source.pathname.replace(/\/$/, "") || !Number.isSafeInteger(page) || page < 1) continue;
      url.hash = "";
      links.set(page, url.href);
    }
    if (current > 1 && !links.has(1)) {
      const first = new URL(href);
      first.hash = "";
      first.searchParams.set("p", "1");
      links.set(1, first.href);
    }
    const scope = topic?.enhanced ? topic.titleElement.closest(".post-detail") : doc;
    const stats = [...scope.querySelectorAll(topic?.enhanced ? ".comment-wrapper > .my-cell" : "#Main .box > .cell .gray, #Main .box > .cell .fr")]
      .map(text).find(value => /[\d,]+\s*(?:条回复|replies|reply)/i.test(value));
    return { current, links, total: Number(stats?.match(/[\d,]+(?=\s*(?:条回复|replies|reply))/i)?.[0].replaceAll(",", "")) || 0 };
  }

  function thread(replies) {
    const sorted = [...replies].sort((a, b) => a.floor - b.floor);
    const byFloor = new Map(sorted.map(reply => [reply.floor, reply]));
    const byId = new Map(sorted.filter(reply => reply.id).map(reply => [reply.id, reply]));
    const recentByAuthor = new Map();
    return sorted.map(reply => {
      const { floor, id, author } = reply.target;
      const reference = floor || id ? byFloor.get(floor) ?? byId.get(id) : recentByAuthor.get(author?.toLowerCase());
      const parent = reference?.floor < reply.floor ? reference.floor : null;
      if (reply.author) recentByAuthor.set(reply.author.toLowerCase(), reply);
      return { ...reply, parent, missingFloor: !parent && floor ? floor : null, inferred: Boolean(parent && !floor && !id) };
    });
  }

  function group(replies) {
    const available = new Set(replies.map(reply => reply.floor));
    const children = new Map();
    for (const reply of replies) {
      const key = available.has(reply.parent) ? reply.parent : null;
      if (!children.has(key)) children.set(key, []);
      children.get(key).push(reply);
    }
    return children;
  }

  function replyIndent(depth, width) {
    const step = width < 480 ? 14 : 22;
    const limit = Math.min(220, width * 0.36);
    const fullDepth = Math.max(1, Math.floor(limit / (step * 2)));
    if (depth <= fullDepth) return depth * step;
    const remaining = Math.max(1, limit - fullDepth * step);
    return Math.round(limit - remaining * Math.exp(-(depth - fullDepth) * step / remaining));
  }

  return { findTopic, readTopic, readReplies, pageInfo, thread, group, replyIndent };
})();
