.glass-drag-dashboard [data-card-handle] {
  position: absolute;
  top: 1px;
  left: 50%;
  translate: -50% 0;
  z-index: 3;
  display: grid;
  place-items: center;
  width: 42px;
  height: 21px;
  padding: 0;
  color: var(--muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.glass-drag-dashboard [data-card-handle] svg {
  opacity: 0.7;
  pointer-events: none;
}
.glass-drag-dashboard
  [data-card-handle]:is(:focus-visible, :hover, [aria-pressed="true"]) {
  background: var(--chip);
  border-color: var(--edge-hi);
  color: var(--text);
}
.glass-drag-dashboard [data-card-handle]:focus-visible,
.glass-drag-dashboard .glass-layout-reset:focus-visible {
  outline: 2px solid var(--cat-1);
  outline-offset: 1px;
}
.glass-drag-dashboard [data-card-key][data-card-selected] {
  outline: 2px solid var(--cat-1);
  outline-offset: -1px;
}
.glass-drag-dashboard [data-card-key][data-card-floating] {
  z-index: 30;
  pointer-events: none;
  /* The chart's GSAP tilt writes an inline "translate: none" after its entrance. */
  translate: var(--glass-drag-x, 0px) var(--glass-drag-y, 0px) !important;
  transform: none !important;
  will-change: translate;
  cursor: grabbing;
}
.glass-drag-dashboard [data-card-key][data-card-floating] * {
  pointer-events: none !important;
}
.glass-drag-dashboard [data-drop-side] {
  outline: 2px dashed var(--cat-1);
  outline-offset: 3px;
}
.glass-drag-dashboard .glass-layout-reset {
  color: var(--text);
  font: inherit;
  font-size: 12px;
  font-weight: 650;
  min-height: 36px;
  padding: 6px 12px;
  border-radius: 20px;
  border: 1px solid var(--edge-hi);
  background: var(--glass);
  cursor: pointer;
}
.glass-drag-dashboard .glass-layout-reset[hidden] {
  display: none;
}
.glass-drag-dashboard .glass-layout-announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Untouched boards keep the chart's original row groups and exact breakpoints. Once customized,
   widths follow each card's original type; any partial row shares the available space. */
.glass-drag-dashboard [data-card-board][data-custom-order] {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.glass-drag-dashboard
  [data-card-board][data-custom-order]
  > :not([data-card-key]) {
  display: none;
}
.glass-drag-dashboard [data-card-board][data-custom-order] > [data-card-key] {
  flex: 1 0 var(--glass-card-basis, 100%);
  min-width: 0;
  max-width: 100%;
}
.glass-drag-dashboard [data-card-size="quarter"] {
  --glass-card-basis: calc(25% - 12px);
}
.glass-drag-dashboard [data-card-size="third"] {
  --glass-card-basis: calc(33.333% - 10.667px);
}
.glass-drag-dashboard [data-card-size="half"] {
  --glass-card-basis: calc(50% - 8px);
}
.glass-drag-dashboard [data-card-size="two-fifths"] {
  --glass-card-basis: calc(40% - 6.4px);
}
.glass-drag-dashboard [data-card-size="three-fifths"] {
  --glass-card-basis: calc(60% - 9.6px);
}
.glass-drag-dashboard [data-card-size="five-ninths"] {
  --glass-card-basis: calc(55.55% - 8.9px);
}
.glass-drag-dashboard [data-card-size="four-ninths"] {
  --glass-card-basis: calc(44.44% - 7.1px);
}
@container glass-insights (max-width: 980px) {
  .glass-drag-dashboard [data-card-size="quarter"] {
    --glass-card-basis: calc(50% - 8px);
  }
}
@container glass-insights (max-width: 860px) {
  .glass-drag-dashboard
    [data-card-size]:not([data-card-size="quarter"]):not(
      [data-card-size="third"]
    ) {
    --glass-card-basis: 100%;
  }
}
@container glass-insights (max-width: 760px) {
  .glass-drag-dashboard [data-card-size="third"] {
    --glass-card-basis: 100%;
  }
}
@container glass-insights (max-width: 440px) {
  .glass-drag-dashboard [data-card-size="quarter"] {
    --glass-card-basis: 100%;
  }
}
@media (pointer: coarse) {
  .glass-drag-dashboard [data-card-handle] {
    width: 48px;
    height: 29px;
  }
}
