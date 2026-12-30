function scrollParents(node) {
  const viewport = node.ownerDocument.scrollingElement;
  const result = [];
  for (
    let parent = node.parentElement;
    parent && parent !== viewport;
    parent = parent.parentElement
  ) {
    if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY))
      result.push(parent);
  }
  if (viewport) result.push(viewport);
  return result;
}
function scrollTotal(nodes) {
  return nodes.reduce((sum, el) => sum + el.scrollTop, 0);
}
function scrollAtEdge(p, now) {
  const dt = Math.min(32, now - p.lastFrame);
  p.lastFrame = now;
  for (const el of p.scrollParents) {
    const isViewport = el === el.ownerDocument.scrollingElement;
    const box = el.getBoundingClientRect();
    const top = isViewport ? 0 : Math.max(0, box.top);
    const bottom = isViewport ? innerHeight : Math.min(innerHeight, box.bottom);
    const zone = Math.min(84, (bottom - top) / 5);
    if (zone <= 0 || p.x < box.left || p.x > box.right) continue;
    const speed =
      p.y > bottom - zone
        ? Math.min(1, (p.y - bottom + zone) / zone)
        : -Math.max(0, Math.min(1, (top + zone - p.y) / zone));
    if (
      speed === 0 ||
      (speed < 0
        ? el.scrollTop <= 0
        : el.scrollTop + el.clientHeight >= el.scrollHeight - 1)
    )
      continue;
    el.scrollTop += Math.sign(speed) * Math.max(1, dt * speed * speed);
    break;
  }
}
function sizeOf(card) {
  const parent = card.parentElement;
  if (parent.matches(".grid-4")) return "quarter";
  if (parent.matches(".grid-3")) return "third";
  if (parent.matches(".row-c,.grid-2.even")) return "half";
  if (parent.matches(".row-a"))
    return parent.firstElementChild === card ? "two-fifths" : "three-fifths";
  if (parent.matches(".grid-2"))
    return parent.firstElementChild === card ? "five-ninths" : "four-ninths";
  return "full";
}
function mountGlassCardLayout(
  host,
  page,
  storageKey = "analytics-drag-dashboard.v1",
) {
  const sections = Array.from(
    host.querySelectorAll(
      ":scope > .stack, :scope > .grid-4, :scope > .grid-3",
    ),
  );
  if (!sections.length) return () => {};
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const store = storageKey + ":" + page;
  const board = doc.createElement("div");
  board.dataset.cardBoard = page;
  sections[0].before(board);
  board.append(...sections);
  const cards = Array.from(board.querySelectorAll("article.card")).map(
    (node, index) => {
      const name =
        node.getAttribute("aria-label") ||
        node.querySelector("h2,h3,.label")?.textContent?.trim() ||
        "Card " + (index + 1);
      const key = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      node.dataset.cardKey = key;
      node.dataset.cardSize = sizeOf(node);
      const origin = doc.createComment("Card: " + key);
      node.before(origin);
      const handle = doc.createElement("button");
      handle.type = "button";
      handle.dataset.cardHandle = "";
      handle.setAttribute("aria-label", "Déplacer : " + name);
      handle.setAttribute("aria-pressed", "false");
      handle.title =
        "Déplacer la carte ou utiliser Espace, les flèches et Entrée.";
      handle.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 18 12" width="15" height="10" fill="currentColor"><circle cx="3" cy="3" r="1.45"/><circle cx="9" cy="3" r="1.45"/><circle cx="15" cy="3" r="1.45"/><circle cx="3" cy="9" r="1.45"/><circle cx="9" cy="9" r="1.45"/><circle cx="15" cy="9" r="1.45"/></svg>';
      node.prepend(handle);
      return {
        node,
        handle,
        name,
        key,
        origin,
      };
    },
  );
  const live = doc.createElement("div");
  live.className = "glass-layout-announcement";
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  host.append(live);
  const reset = doc.createElement("button");
  reset.type = "button";
  reset.className = "glass-layout-reset";
  reset.textContent = "Réinitialiser l’ordre";
  reset.title = "Rétablir la disposition initiale";
  (
    host.querySelector(".toolbar .controls") || host.querySelector(".toolbar")
  )?.append(reset);
  const ctrl = new AbortController();
  const options = {
    signal: ctrl.signal,
  };
  let order = cards.slice();
  let source = null,
    target = null,
    pointer = null;
  let frame = 0,
    ignoreClick = false;
  let targetSide = "before";
  function apply(next, persist) {
    order = next;
    const custom = order.some((c, i) => cards[i] !== c);
    reset.hidden = !custom;
    if (custom) {
      board.setAttribute("data-custom-order", "");
      board.append(...order.map((c) => c.node));
    } else {
      board.removeAttribute("data-custom-order");
      for (const c of cards)
        if (c.origin.nextSibling !== c.node) c.origin.after(c.node);
    }
    if (persist) {
      try {
        if (custom)
          win.localStorage.setItem(
            store,
            JSON.stringify(order.map((c) => c.key)),
          );
        else win.localStorage.removeItem(store);
      } catch {}
    }
  }
  function restore(value) {
    let ids;
    try {
      ids = JSON.parse(value ?? "null");
    } catch {}
    const byKey = new Map(cards.map((c) => [c.key, c]));
    const valid = new Set();
    if (Array.isArray(ids))
      for (const id of ids) {
        const card = byKey.get(id);
        if (card) valid.add(card);
      }
    apply([...valid, ...cards.filter((c) => !valid.has(c))], false);
  }
  function highlight(next, side) {
    if (target === next && targetSide === side) return;
    if (target) delete target.node.dataset.dropSide;
    target = next;
    targetSide = side;
    if (next) next.node.dataset.dropSide = side;
  }
  function pick(card) {
    source = card;
    card.node.dataset.cardSelected = "";
    card.handle.setAttribute("aria-pressed", "true");
    live.textContent =
      card.name +
      " sélectionnée. Choisissez une autre poignée ou utilisez les flèches et Entrée.";
  }
  function finish(drop, focus = false) {
    cancelAnimationFrame(frame);
    if (pointer) {
      const p = pointer;
      pointer = null;
      const handle = p.source.handle;
      if (handle.hasPointerCapture(p.id)) handle.releasePointerCapture(p.id);
      delete p.source.node.dataset.cardFloating;
      p.source.node.style.removeProperty("--glass-drag-x");
      p.source.node.style.removeProperty("--glass-drag-y");
    }
    const picked = source,
      destination = target,
      after = targetSide === "after";
    highlight(null, "before");
    if (!picked) return;
    source = null;
    delete picked.node.dataset.cardSelected;
    picked.handle.setAttribute("aria-pressed", "false");
    if (drop && destination && picked !== destination) {
      const next = order.filter((c) => c !== picked);
      next.splice(next.indexOf(destination) + (after ? 1 : 0), 0, picked);
      apply(next, true);
      live.textContent =
        picked.name +
        " déplacée en position " +
        (next.indexOf(picked) + 1) +
        " sur " +
        next.length +
        ".";
    } else {
      live.textContent = picked.name + " stayed in place.";
    }
    if (focus)
      picked.handle.focus({
        preventScroll: true,
      });
  }
  function aim(p) {
    const hit = doc.elementFromPoint(p.x, p.y)?.closest("[data-card-key]");
    const next = hit
      ? order.find((c) => c.node === hit && c !== source)
      : undefined;
    if (next) {
      const bounds = next.node.getBoundingClientRect();
      const fraction = (p.y - bounds.top) / bounds.height;
      const sourceIndex = order.indexOf(p.source),
        targetIndex = order.indexOf(next);
      const natural = targetIndex > sourceIndex ? "after" : "before";
      const side =
        Math.abs(targetIndex - sourceIndex) < 2
          ? natural
          : fraction < 0.28
            ? "before"
            : fraction > 0.72
              ? "after"
              : natural;
      highlight(next, side);
    } else {
      highlight(null, "before");
    }
  }
  function paint(now) {
    const p = pointer;
    if (!p?.active) return;
    scrollAtEdge(p, now);
    const dy = p.y - p.startY + scrollTotal(p.scrollParents) - p.initialScroll;
    p.source.node.style.setProperty("--glass-drag-x", p.x - p.startX + "px");
    p.source.node.style.setProperty("--glass-drag-y", dy + "px");
    aim(p);
    frame = requestAnimationFrame(paint);
  }
  function select(card) {
    if (!source) {
      pick(card);
      return;
    }
    if (source !== card)
      highlight(
        card,
        order.indexOf(source) < order.indexOf(card) ? "after" : "before",
      );
    finish(true, true);
  }
  for (const card of cards) {
    const handle = card.handle;
    handle.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0 || pointer) return;
        ignoreClick = false;
        const parents = scrollParents(card.node);
        pointer = {
          source: card,
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          x: e.clientX,
          y: e.clientY,
          scrollParents: parents,
          initialScroll: scrollTotal(parents),
          active: false,
          lastFrame: performance.now(),
        };
        handle.setPointerCapture(e.pointerId);
      },
      options,
    );
    handle.addEventListener(
      "pointermove",
      (e) => {
        const p = pointer;
        if (!p || p.id !== e.pointerId) return;
        p.x = e.clientX;
        p.y = e.clientY;
        if (
          p.active ||
          Math.hypot(p.x - p.startX, p.y - p.startY) <
            (e.pointerType === "touch" ? 7 : 4)
        )
          return;
        if (source && source !== card) {
          delete source.node.dataset.cardSelected;
          source.handle.setAttribute("aria-pressed", "false");
        }
        p.active = true;
        pick(card);
        card.node.dataset.cardFloating = "";
        paint(performance.now());
      },
      options,
    );
    handle.addEventListener(
      "pointerup",
      (e) => {
        const p = pointer;
        if (!p || p.id !== e.pointerId) return;
        if (p.active) {
          p.x = e.clientX;
          p.y = e.clientY;
          aim(p);
          ignoreClick = true;
          finish(true);
        } else {
          pointer = null;
          if (handle.hasPointerCapture(e.pointerId))
            handle.releasePointerCapture(e.pointerId);
        }
      },
      options,
    );
    const cancelPointer = (e) => {
      if (pointer?.id === e.pointerId) finish(false);
    };
    handle.addEventListener("pointercancel", cancelPointer, options);
    handle.addEventListener("lostpointercapture", cancelPointer, options);
    handle.addEventListener(
      "click",
      () => {
        if (ignoreClick) {
          ignoreClick = false;
          return;
        }
        select(card);
      },
      options,
    );
    handle.addEventListener(
      "keydown",
      (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (!e.repeat) select(card);
          return;
        }
        if (
          !source ||
          pointer ||
          ![
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
          ].includes(e.key)
        )
          return;
        e.preventDefault();
        const from = order.indexOf(source),
          current = order.indexOf(target ?? source);
        const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
        const index =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? order.length - 1
              : Math.max(0, Math.min(order.length - 1, current + step));
        highlight(
          index === from ? null : order[index],
          index > from ? "after" : "before",
        );
        order[index].node.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
        live.textContent =
          source.name +
          ", position " +
          (index + 1) +
          " sur " +
          order.length +
          ".";
      },
      options,
    );
  }
  win.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && source) {
        e.preventDefault();
        finish(false);
      }
    },
    options,
  );
  win.addEventListener("blur", () => finish(false), options);
  win.addEventListener(
    "storage",
    (e) => {
      if (e.key !== store && e.key !== null) return;
      finish(false);
      restore(e.newValue);
    },
    options,
  );
  reset.addEventListener(
    "click",
    () => {
      finish(false);
      apply(cards.slice(), true);
      cards[0]?.handle.focus({
        preventScroll: true,
      });
      live.textContent = "Disposition initiale rétablie.";
    },
    options,
  );
  try {
    restore(win.localStorage.getItem(store));
  } catch {
    apply(cards.slice(), false);
  }
  return () => {
    ctrl.abort();
    finish(false);
    apply(cards.slice(), false);
    for (const card of cards) {
      card.handle.remove();
      card.origin.remove();
      delete card.node.dataset.cardKey;
      delete card.node.dataset.cardSize;
    }
    board.before(...sections);
    board.remove();
    reset.remove();
    live.remove();
  };
}
