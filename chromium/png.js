"use strict";

globalThis.V2EXSharePNG = (() => {
  const gutter = 24;
  const padding = 34;
  const footerSpace = 68;
  const maxSide = 15000;
  const maxPixels = 14_500_000;
  const ink = "#20302b";
  const muted = "#526760";
  const accent = "#21634f";
  const rule = "#dce9e2";
  const paper = "#eef4f0";
  const white = "#ffffff";
  const lightGreen = "#e5f1ea";
  const softGreen = "#f2f8f4";
  const sans = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif';
  const mono = 'Consolas, Menlo, "Noto Sans Mono CJK SC", monospace';
  const cannotStartLine = /^[，。！？、：；）》】〕〉」』〗％…—,.!?;:%)\]}]/u;
  const cannotEndLine = /[（《【〔〈「『〖([{]$/u;

  function label(ctx, value, x, y, { size = 13, color = ink, font = sans, weight = 400, align = "left", baseline = "top" } = {}) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(value, x, y);
    ctx.textAlign = "left";
  }

  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function roundedPath(ctx, x, y, w, h, radius) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
    else ctx.rect(x, y, w, h);
  }

  function box(ctx, x, y, width, height, radius, fill, border) {
    roundedPath(ctx, x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }

  function replyBadge(ctx, value, right, centerY, fill, color, weight) {
    const size = 11;
    const height = 21;
    ctx.font = `${weight} ${size}px ${sans}`;
    const width = Math.max(34, Math.ceil(ctx.measureText(value).width) + 12);
    box(ctx, right - width, centerY - height / 2, width, height, 6, fill);
    label(ctx, value, right - width / 2, centerY, { size, color, weight, align: "center", baseline: "middle" });
    return width;
  }

  function lineLayout(ctx, runs, availableWidth, size, options) {
    const lines = [];
    let line = [];
    let used = 0;
    let trailing = true;
    const graphemes = globalThis.Intl?.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

    function finish() {
      while (!options.code && line.at(-1)?.value === " ") line.pop();
      lines.push(line);
      line = [];
      used = 0;
    }

    for (const run of runs) {
      const font = `${run.italic ? "italic " : ""}${run.bold || options.bold ? 700 : 400} ${size}px ${run.mono || options.code ? mono : sans}`;
      ctx.font = font;
      const tokens = run.text.match(/\n|[^\S\n]+|[\x21-\x7e]+|[^\x00-\x7f]+/gu) ?? [];
      function push(value) {
        const blank = /^ +$/.test(value);
        if (!options.code && blank && !line.length) return;
        const length = ctx.measureText(value).width;
        if (used + length > availableWidth && line.length) {
          let carry = [];
          if (!options.code && !blank && line.length > 1) {
            let split = line.length;
            if (cannotStartLine.test(value)) {
              while (split > 1 && cannotStartLine.test(line[split - 1].value)) split--;
              if (split > 1) split--;
            }
            while (split > 1 && cannotEndLine.test(line[split - 1].value)) split--;
            const tail = line.slice(split);
            if (tail.reduce((sum, token) => sum + token.length, length) <= availableWidth) carry = line.splice(split);
          }
          finish();
          for (const token of carry) {
            token.x = used;
            line.push(token);
            used += token.length;
          }
        }
        if (!options.code && blank && !line.length) return;
        line.push({
          value, x: used, length, font, link: run.link, highlight: run.highlight, strike: run.strike,
          color: options.color ?? (run.link || run.bold ? accent : ink)
        });
        used += length;
      }

      for (const token of tokens) {
        if (token === "\n") {
          finish();
          trailing = true;
          continue;
        }
        trailing = false;
        const value = options.code ? token : /^\s+$/.test(token) ? " " : token;
        if (ctx.measureText(value).width <= availableWidth && /^[\x00-\x7f]+$/.test(value)) push(value);
        else {
          const parts = graphemes ? [...graphemes.segment(value)].map(item => item.segment) : Array.from(value);
          for (const part of parts) push(part);
        }
      }
    }
    if (line.length || trailing && options.code) finish();
    return lines;
  }

  function plain(text) {
    return [{ text }];
  }

  function textRows(ctx, runs, w, size, options = {}) {
    const height = Math.ceil(size * (options.lineSpacing ?? (options.code ? 1.62 : 1.75)));
    return lineLayout(ctx, runs, w, size, options).map(line => ({
      height,
      draw(canvas, x, y) {
        canvas.textBaseline = "top";
        for (const token of line) {
          canvas.font = token.font;
          if (token.highlight) rect(canvas, x + token.x, y + 3, token.length, size + 3, "#fff0b9");
          canvas.fillStyle = token.color;
          canvas.fillText(token.value, x + token.x, y + 4);
          if (token.link) rect(canvas, x + token.x, y + size + 4, token.length, 1, "#91b9a7");
          if (token.strike) rect(canvas, x + token.x, y + 4 + size * 0.56, token.length, 1, token.color);
        }
      }
    }));
  }

  function gap(height) {
    return { height };
  }

  function surface(rows, width, { fill = white, border, rail, radius = 12, padX = 16, padY = 12 } = {}) {
    const height = rows.reduce((sum, row) => sum + row.height, padY * 2);
    return {
      height,
      draw(ctx, x, y) {
        box(ctx, x, y, width, height, radius, fill, border);
        if (rail) box(ctx, x + 6, y + 8, 3, height - 16, 1.5, rail);
        let top = y + padY;
        for (const row of rows) {
          row.draw?.(ctx, x + padX, top);
          top += row.height;
        }
      }
    };
  }

  function blockRows(ctx, blocks, availableWidth, assets, size) {
    return blocks.flatMap(block => {
      const quote = Math.min(block.quote, 3);
      const inset = quote ? 14 + (quote - 1) * 6 : 0;
      const rightInset = quote ? 12 : 0;
      const code = block.kind === "code";
      const codePad = 14;
      const width = availableWidth - inset - rightInset - (code ? codePad * 2 : 0);
      let rows;
      if (block.kind === "image") {
        const image = assets.get(block.url);
        if (image) {
          const ratio = Math.min(width / image.naturalWidth, 900 / image.naturalHeight, 1);
          rows = [{
            height: Math.max(1, Math.round(image.naturalHeight * ratio)),
            draw(canvas, x, y) { canvas.drawImage(image, x, y, Math.max(1, Math.round(image.naturalWidth * ratio)), this.height); }
          }];
        } else {
          const description = ["[图片未能加载]", block.alt, block.url].filter(Boolean).join(" ");
          rows = textRows(ctx, plain(description), width, 12, { color: muted });
        }
      } else if (block.kind === "rule") {
        rows = [{ height: 8, draw: (canvas, x, y) => rect(canvas, x, y + 3, width, 1, rule) }];
      } else {
        const heading = block.kind === "heading";
        rows = textRows(ctx, block.runs, width - (heading && !quote ? 12 : 0), heading ? size + 3 : code ? size - 1 : size, {
          bold: heading, code, color: heading ? accent : undefined, lineSpacing: heading ? 1.45 : undefined
        });
        if (heading && !quote) {
          const labels = rows;
          rows = [{
            height: labels.reduce((sum, row) => sum + row.height, 0),
            draw(canvas, x, y) {
              box(canvas, x, y + 6, 3, this.height - 10, 1.5, "#73ab94");
              for (const row of labels) {
                row.draw(canvas, x + 12, y);
                y += row.height;
              }
            }
          }];
        }
      }
      if (code) rows = [surface(rows, availableWidth - inset - rightInset, { fill: "#edf3f9", padX: codePad, padY: 9, radius: 7 })];
      if (quote) rows = [surface(rows, availableWidth, { fill: softGreen, rail: "#9bbfad", padX: inset, padY: 6, radius: 7 })];
      return [...rows, gap(block.kind === "heading" ? 7 : code || quote ? 12 : size > 15 ? 11 : 7)];
    });
  }

  function runtimeImage(url) {
    const runtime = (globalThis.browser ?? globalThis.chrome)?.runtime;
    if (!runtime || !/^https:\/\/(?:[\w-]+\.)*v2ex\.com\//i.test(url)) return Promise.resolve(null);
    if (globalThis.browser) return runtime.sendMessage({ type: "v2ex-share:image", url }).catch(() => null);
    return new Promise(resolve => runtime.sendMessage({ type: "v2ex-share:image", url }, data => {
      resolve(runtime.lastError ? null : data);
    }));
  }

  function loadImage(url, anonymous) {
    return new Promise(resolve => {
      const image = new Image();
      const timer = setTimeout(() => complete(null), 7000);
      function complete(value) {
        clearTimeout(timer);
        image.onload = null;
        image.onerror = null;
        if (!value) image.removeAttribute("src");
        resolve(value);
      }
      if (anonymous) image.crossOrigin = "anonymous";
      image.referrerPolicy = "no-referrer";
      image.onload = () => complete(image.naturalWidth && image.naturalHeight ? image : null);
      image.onerror = () => complete(null);
      image.src = url;
    });
  }

  function canvasSafe(image) {
    if (!image) return null;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d");
    try {
      ctx.drawImage(image, 0, 0, 1, 1);
      ctx.getImageData(0, 0, 1, 1);
      return image;
    } catch {
      return null;
    }
  }

  async function loadAssets(topic, replies, notify, signal) {
    const blocks = [...topic.blocks, ...topic.appendices.flatMap(item => item.blocks), ...replies.flatMap(reply => reply.blocks)];
    const urls = [...new Set([...blocks.filter(block => block.kind === "image").map(block => block.url), ...replies.map(reply => reply.avatar)].filter(Boolean))];
    const assets = new Map();
    for (let start = 0; start < urls.length; start += 6) {
      signal.throwIfAborted();
      const batch = urls.slice(start, start + 6);
      await Promise.all(batch.map(async url => {
        try {
          let image = canvasSafe(await loadImage(url, true));
          if (!image && !signal.aborted) {
            const data = await runtimeImage(url);
            if (data) image = canvasSafe(await loadImage(data, false));
          }
          if (image) assets.set(url, image);
        } catch {
          // The image's location is preserved as a text placeholder.
        }
      }));
      notify(`正在准备图片 ${Math.min(start + 6, urls.length)} / ${urls.length}`);
    }
    return assets;
  }

  function replyHeader(reply, topic, assets, width) {
    return {
      height: 38,
      draw(ctx, x, y) {
        const photo = assets.get(reply.avatar);
        const avatarSize = 29;
        box(ctx, x, y + 2, avatarSize, avatarSize, 8, lightGreen);
        if (photo) {
          const side = Math.min(photo.naturalWidth, photo.naturalHeight);
          ctx.save();
          roundedPath(ctx, x, y + 2, avatarSize, avatarSize, 8);
          ctx.clip();
          ctx.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, x, y + 2, avatarSize, avatarSize);
          ctx.restore();
        } else label(ctx, Array.from(reply.author || "?")[0].toUpperCase(), x + avatarSize / 2, y + 9, { size: 12, color: accent, weight: 700, align: "center" });

        const end = x + width;
        const centerY = y + 2 + avatarSize / 2;
        const floorWidth = replyBadge(ctx, `#${reply.floor}`, end, centerY, "#edf2ef", muted, 650);
        const likeWidth = reply.likes
          ? replyBadge(ctx, `♥ ${reply.likes}`, end - floorWidth - 7, centerY, "#fce3eb", "#a62048", 700) + 7
          : 0;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 39, y, Math.max(0, width - 48 - floorWidth - likeWidth), 35);
        ctx.clip();
        label(ctx, reply.author || "未知用户", x + 39, y + 2, { size: 15, weight: 700 });
        const authorWidth = ctx.measureText(reply.author || "未知用户").width;
        if (reply.author && reply.author.toLowerCase() === topic.author.toLowerCase()) {
          box(ctx, x + 46 + authorWidth, y + 2, 23, 16, 4, "#e1ecfa");
          label(ctx, "OP", x + 57.5 + authorWidth, y + 5, { size: 10, color: "#245b8c", weight: 700, align: "center" });
        }
        label(ctx, reply.time, x + 39, y + 22, { size: 10, color: muted });
        ctx.restore();
      }
    };
  }

  function layout(topic, replies, assets, total, width) {
    const ctx = document.createElement("canvas").getContext("2d");
    const cardWidth = width - gutter * 2;
    const bodyWidth = cardWidth - padding * 2;
    const drawing = [];
    let y = gutter;

    function add(rows) {
      for (const row of rows) {
        if (row.draw) drawing.push({ row, x: gutter, y });
        y += row.height;
      }
    }

    const node = topic.node ? `  /  ${topic.node}` : "";
    const meta = [topic.author && `@${topic.author}`, topic.time].filter(Boolean).join("  ·  ");
    const masthead = [
      ...textRows(ctx, plain(`V2EX${node}`), bodyWidth, 14, { bold: true, color: accent }), gap(10),
      ...textRows(ctx, plain(topic.title), bodyWidth, 35, { bold: true, lineSpacing: 1.34 })
    ];
    if (meta) masthead.push(gap(9), ...textRows(ctx, plain(meta), bodyWidth, 13, { color: muted }));
    add([surface(masthead, cardWidth, { fill: lightGreen, border: "#d4e7dc", radius: 16, padX: padding, padY: 26 })]);

    const main = [];
    if (topic.blocks.length) {
      main.push(...textRows(ctx, plain("正文"), bodyWidth, 18, { bold: true, color: accent }), gap(10));
      main.push(...blockRows(ctx, topic.blocks, bodyWidth, assets, 17));
    }
    for (const appendix of topic.appendices) {
      const inner = bodyWidth - 40;
      const byline = [{ text: "楼主附言", bold: true }];
      if (appendix.time) byline.push({ text: `  ·  ${appendix.time}` });
      const rows = textRows(ctx, byline, inner, 15);
      rows.push(gap(6), ...blockRows(ctx, appendix.blocks, inner, assets, 16));
      main.push(gap(6), surface(rows, bodyWidth, { fill: softGreen, rail: "#7eaf98", padX: 20, padY: 15 }));
    }
    if (main.length) add([gap(16), surface(main, cardWidth, { border: rule, padX: padding, padY: 22 })]);

    const groups = globalThis.V2EXShareTopic.group(replies);
    const discussion = [];
    function addReply(reply, depth, parentOffset = 0, rails = []) {
      const offset = globalThis.V2EXShareTopic.replyIndent(depth, bodyWidth);
      const indent = offset - parentOffset;
      const visibleRails = indent >= 3 ? [...rails, parentOffset + indent / 2] : rails;
      const available = bodyWidth - offset;
      const textOffset = 39;
      const replyWidth = available - textOffset;
      const header = replyHeader(reply, topic, assets, available);
      const rows = [];
      const reference = reply.parent ?? reply.missingFloor;
      if (reference && (!depth || indent < 6)) {
        const note = `${reply.inferred ? "可能回复" : "回复"} #${reference}${depth ? "" : "（未收录）"}`;
        rows.push(...textRows(ctx, plain(note), replyWidth, 12, { color: muted }));
      }
      rows.push(...blockRows(ctx, reply.blocks, replyWidth, assets, 15));
      discussion.push({
        height: rows.reduce((sum, row) => sum + row.height, header.height + 11),
        draw(canvas, x, top) {
          for (const rail of visibleRails) rect(canvas, x + rail, top, 1, this.height, "#c0d7cb");
          header.draw(canvas, x + offset, top + 5);
          let rowTop = top + header.height + 5;
          for (const row of rows) {
            row.draw?.(canvas, x + offset + textOffset, rowTop);
            rowTop += row.height;
          }
        }
      });
      for (const child of groups.get(reply.floor) ?? []) addReply(child, depth + 1, offset, visibleRails);
    }
    if (replies.length) {
      discussion.push(...textRows(ctx, plain("讨论节选"), bodyWidth, 19, { bold: true, color: accent }));
      discussion.push(...textRows(ctx, plain(`已收录 ${replies.length} / ${total} 条评论`), bodyWidth, 13, { color: muted }), gap(7));
      for (const [index, reply] of (groups.get(null) ?? []).entries()) {
        if (index) discussion.push({ height: 12, draw: (canvas, x, top) => rect(canvas, x, top + 4, bodyWidth, 1, rule) });
        addReply(reply, 0);
      }
      add([gap(16), surface(discussion, cardWidth, { border: rule, padX: padding, padY: 22 })]);
    }
    return { drawing, height: y + footerSpace };
  }

  function renderImage(topic, sheet, width, date) {
    const canvas = document.createElement("canvas");
    const { height, drawing } = sheet;
    const scale = Math.min(2, maxSide / width, maxSide / height, Math.sqrt(maxPixels / (width * height)));
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("浏览器未能创建长图画布，可以少选几条评论再试。");
    ctx.scale(canvas.width / width, canvas.height / height);
    rect(ctx, 0, 0, width, height, paper);
    for (const { row, x, y } of drawing) row.draw(ctx, x, y);
    label(ctx, `原帖  ${topic.url}`, gutter + 8, height - 49, { size: 12, color: accent });
    label(ctx, `导出于 ${date}`, gutter + 8, height - 29, { size: 11, color: muted });
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      canvas.width = canvas.height = 1;
      if (blob) resolve(blob);
      else reject(new Error("浏览器未能生成 PNG。"));
    }, "image/png"));
  }

  async function generate(topic, replies, total, width, notify, signal) {
    const assets = await loadAssets(topic, replies, notify, signal);
    signal.throwIfAborted();
    notify("正在生成 PNG 长图…");
    const sheet = layout(topic, replies, assets, Math.max(total, replies.length), width);
    const date = new Date().toLocaleDateString("zh-CN");
    return renderImage(topic, sheet, width, date);
  }

  return { generate, paper };
})();
