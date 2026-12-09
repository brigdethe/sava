import { imageAsset } from "../lib/imageAssets.js";
import { ShoppingBag } from "lucide-react";
// Adapted from SevenDesign's Scoop Bag component. See docs/asset-credits.md.
import {
  jsx as _jsx,
  jsxs as _jsxs,
  Fragment as _Fragment,
} from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const RM_CSS =
  "@media (prefers-reduced-motion: reduce){[data-rm],[data-rm] *{transition-duration:0.01ms!important;transition-delay:0s!important;animation-duration:0.01ms!important;animation-delay:0s!important}}";
const KEY = "scoop-bag";
const EV = "scoop-bag-change";
const OPEN = "scoop-bag-open";
function srcOf(image) {
  if (typeof image === "string") return image;
  return typeof image?.src === "string" ? image.src : "";
}
function normalizeItem(item, quantity) {
  if (typeof item?.name !== "string" || !item.name.trim()) return null;
  const qty = typeof quantity === "string" ? Number(quantity) : quantity;
  if (!Number.isSafeInteger(qty) || qty <= 0) return null;
  const size = typeof item.size === "string" ? item.size : "";
  const rawPrice =
    typeof item.price === "string" ? Number(item.price) : item.price;
  return {
    id: `${item.name}|${size}`.toLowerCase(),
    name: item.name,
    size,
    price: Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0,
    image: srcOf(item.image),
    imageFilter: typeof item.imageFilter === "string" ? item.imageFilter : "none",
    qty,
  };
}
export function readBag() {
  try {
    const records = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(records)) return [];
    const items = new Map();
    for (const row of records) {
      const item = normalizeItem(row, row?.qty);
      if (!item) continue;
      const existing = items.get(item.id);
      if (existing) existing.qty += item.qty;
      else items.set(item.id, item);
    }
    return [...items.values()];
  } catch {
    return [];
  }
}
export function writeBag(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new CustomEvent(EV));
}
export function addToBag(list, open = true, opener) {
  const items = readBag();
  for (const entry of list) {
    const item = normalizeItem(entry, 1);
    if (!item) continue;
    const found = items.find((existing) => existing.id === item.id);
    if (found) found.qty += 1;
    else items.push(item);
  }
  writeBag(items);
  if (open) window.dispatchEvent(new CustomEvent(OPEN, { detail: { opener } }));
}
export function useBag() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const sync = () => setItems(readBag());
    sync();
    window.addEventListener(EV, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EV, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return items;
}
const money = (c, v) => {
  try {
    return (
      c + new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v)
    );
  } catch {
    return c + v;
  }
};
const fam = (f) => `"${(f || "Satoshi").replace(/"/g, "")}", Satoshi, sans-serif`;
export function BagButton(props) {
  const {
    label = "Bag",
    font = "Satoshi",
    fill = "#17140F",
    text = "#F7F3EC",
    badge = "#D5E5BE",
    badgeText = "#17140F",
    title = "Your bag",
    empty = "Nothing scooped yet.",
    emptyCta = "Find something",
    checkout = "Checkout",
    note = "Taxes and delivery are worked out at checkout.",
    currency = "₵",
    freeOver = 200,
    meterColor = "#D5E5BE",
    tile = "#F1ECE3",
    panel = "#F7F3EC",
    emptyImage = "/assets/YiUnZTXr74PD1drE1Th6MZvyUj4.png",
    style,
  } = props;
  const items = useBag();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [bump, setBump] = useState(false);
  const count = items.reduce((s, x) => s + x.qty, 0);
  const total = items.reduce((s, x) => s + x.qty * (x.price || 0), 0);
  const prev = useRef(count);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const triggerRef = useRef(null);
  const openerRef = useRef(null);
  const openDrawer = useCallback((opener) => {
    if (!openerRef.current) {
      openerRef.current =
        opener instanceof HTMLElement && opener !== document.body
          ? opener
          : triggerRef.current;
    }
    setOpen(true);
  }, []);
  useEffect(() => {
    setMounted(true);
    const onOpen = (event) =>
      openDrawer(event.detail?.opener ?? document.activeElement);
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, [openDrawer]);
  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 600);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count]);
  const closeDrawer = useCallback(() => {
    const opener = openerRef.current;
    openerRef.current = null;
    (opener?.isConnected ? opener : triggerRef.current)?.focus({
      preventScroll: true,
    });
    setOpen(false);
  }, []);
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const buttons = dialog.querySelectorAll("button:not([disabled])");
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const focused = document.activeElement;
      const edge = event.shiftKey ? first : last;
      if (focused === edge || !dialog.contains(focused)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      html.style.overflow = overflow;
    };
  }, [open, closeDrawer]);
  const setQty = (id, d) => {
    const next = readBag()
      .map((x) => (x.id === id ? { ...x, qty: x.qty + d } : x))
      .filter((x) => x.qty > 0);
    writeBag(next);
  };
  const left = Math.max(0, freeOver - total);
  const pct = freeOver > 0 ? Math.min(1, total / freeOver) : 1;
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
  const drawer = _jsxs("div", {
    "data-rm": "",
    "aria-hidden": open ? undefined : true,
    inert: open ? undefined : "",
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 9e3,
      pointerEvents: open ? "auto" : "none",
      fontFamily: fam(font),
      color: "#17140F",
    },
    children: [
      _jsx("div", {
        onClick: closeDrawer,
        style: {
          position: "absolute",
          inset: 0,
          background: "rgba(23,20,15,0.32)",
          backdropFilter: open ? "blur(8px)" : "blur(0px)",
          WebkitBackdropFilter: open ? "blur(8px)" : "blur(0px)",
          opacity: open ? 1 : 0,
          transition: `opacity 0.7s ${ease}, backdrop-filter 0.7s ${ease}`,
        },
      }),
      _jsxs("aside", {
        ref: dialogRef,
        role: "dialog",
        "aria-modal": true,
        "aria-label": title,
        style: {
          position: "absolute",
          top: 12,
          right: 12,
          bottom: 12,
          width: "min(460px, calc(100vw - 24px))",
          background: panel,
          borderRadius: 28,
          boxShadow: "0 30px 80px rgba(23,20,15,0.25)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transform: open ? "translateX(0)" : "translateX(calc(100% + 24px))",
          transition: `transform 0.9s ${ease}`,
        },
        children: [
          _jsxs("div", {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "26px 26px 18px 28px",
            },
            children: [
              _jsxs("div", {
                style: {
                  fontSize: 28,
                  fontWeight: 600,
                  letterSpacing: "-0.03em",
                },
                children: [
                  title,
                  " ",
                  _jsx("span", {
                    style: { opacity: 0.4 },
                    children: count > 0 ? count : "",
                  }),
                ],
              }),
              _jsx("button", {
                ref: closeRef,
                type: "button",
                "aria-label": "Close",
                onClick: closeDrawer,
                style: {
                  width: 44,
                  height: 44,
                  borderRadius: 999,
                  border: "none",
                  background: "rgba(23,20,15,0.06)",
                  cursor: "pointer",
                  display: "grid",
                  placeItems: "center",
                },
                children: _jsx("svg", {
                  width: "16",
                  height: "16",
                  viewBox: "0 0 16 16",
                  fill: "none",
                  "aria-hidden": true,
                  children: _jsx("path", {
                    d: "M3 3l10 10M13 3L3 13",
                    stroke: "#17140F",
                    strokeWidth: "1.8",
                    strokeLinecap: "round",
                  }),
                }),
              }),
            ],
          }),
          freeOver > 0 &&
            _jsxs("div", {
              style: {
                margin: "0 28px 8px",
                padding: "14px 16px",
                borderRadius: 18,
                background: "rgba(23,20,15,0.04)",
              },
              children: [
                _jsx("div", {
                  style: { fontSize: 14, marginBottom: 10 },
                  children:
                    left > 0
                      ? _jsxs(_Fragment, {
                          children: [
                            _jsx("b", { children: money(currency, left) }),
                            " away from free delivery",
                          ],
                        })
                      : _jsx("b", { children: "Free delivery unlocked" }),
                }),
                _jsx("div", {
                  style: {
                    height: 8,
                    borderRadius: 99,
                    background: "rgba(23,20,15,0.08)",
                    overflow: "hidden",
                  },
                  children: _jsx("div", {
                    style: {
                      height: "100%",
                      width: `${pct * 100}%`,
                      borderRadius: 99,
                      background: meterColor,
                      transition: `width 0.9s ${ease}`,
                    },
                  }),
                }),
              ],
            }),
          _jsxs("div", {
            style: { flex: 1, overflowY: "auto", padding: "8px 28px" },
            children: [
              items.length === 0 &&
                _jsxs("div", {
                  style: {
                    height: "100%",
                    minHeight: 240,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 18,
                    textAlign: "center",
                  },
                  children: [
                    emptyImage && srcOf(emptyImage)
                      ? _jsx("div", {
                          style: {
                            width: 168,
                            height: 212,
                            borderRadius: "999px 999px 22px 22px",
                            overflow: "hidden",
                            background: tile,
                          },
                          children: _jsx("img", {
                            src: srcOf(emptyImage),
                            alt: "",
                            style: {
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                            },
                          }),
                        })
                      : null,
                    _jsx("div", {
                      style: { fontSize: 18, opacity: 0.7 },
                      children: empty,
                    }),
                    _jsx("button", {
                      type: "button",
                      onClick: closeDrawer,
                      style: {
                        height: 48,
                        padding: "0 22px",
                        borderRadius: 999,
                        border: "none",
                        background: "#17140F",
                        color: "#F7F3EC",
                        display: "flex",
                        alignItems: "center",
                        fontFamily: "inherit",
                        fontWeight: 600,
                        fontSize: 15,
                        cursor: "pointer",
                      },
                      children: emptyCta,
                    }),
                  ],
                }),
              items.map((it, i) =>
                _jsxs(
                  "div",
                  {
                    style: {
                      display: "flex",
                      gap: 16,
                      padding: "16px 0",
                      borderTop: i ? "1px solid rgba(23,20,15,0.08)" : "none",
                      opacity: open ? 1 : 0,
                      transform: open ? "translateY(0)" : "translateY(14px)",
                      transition: `opacity 0.6s ease ${0.25 + i * 0.06}s, transform 0.8s ${ease} ${0.25 + i * 0.06}s`,
                    },
                    children: [
                      _jsx("div", {
                        style: {
                          width: 92,
                          height: 112,
                          borderRadius: 18,
                          background: tile,
                          flexShrink: 0,
                          display: "grid",
                          placeItems: "center",
                          overflow: "hidden",
                        },
                        children:
                          it.image &&
                          _jsx("img", {
                            src: imageAsset(it.image, 480),
                            alt: it.name,
                            style: {
                              width: "82%",
                              height: "82%",
                              objectFit: "contain",
                            },
                          }),
                      }),
                      _jsxs("div", {
                        style: {
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        },
                        children: [
                          _jsxs("div", {
                            children: [
                              _jsxs("div", {
                                style: {
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: 10,
                                  fontWeight: 600,
                                  fontSize: 16,
                                },
                                children: [
                                  _jsx("span", { children: it.name }),
                                  _jsx("span", {
                                    style: {
                                      fontVariantNumeric: "tabular-nums",
                                    },
                                    children: money(
                                      currency,
                                      it.price * it.qty,
                                    ),
                                  }),
                                ],
                              }),
                              it.size &&
                                _jsxs("div", {
                                  style: {
                                    fontSize: 14,
                                    opacity: 0.55,
                                    marginTop: 4,
                                  },
                                  children: ["Size ", it.size],
                                }),
                            ],
                          }),
                          _jsxs("div", {
                            style: {
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            },
                            children: [
                              _jsx("div", {
                                style: {
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                  height: 38,
                                  padding: 3,
                                  borderRadius: 999,
                                  border: "1px solid rgba(23,20,15,0.12)",
                                },
                                children: [-1, 1].map((d) =>
                                  _jsxs(
                                    _Fragment,
                                    {
                                      children: [
                                        d === 1 &&
                                          _jsx("span", {
                                            style: {
                                              minWidth: 22,
                                              textAlign: "center",
                                              fontSize: 14,
                                              fontWeight: 600,
                                            },
                                            children: it.qty,
                                          }),
                                        _jsx("button", {
                                          type: "button",
                                          "aria-label":
                                            d < 0 ? "One less" : "One more",
                                          onClick: () => setQty(it.id, d),
                                          style: {
                                            width: 30,
                                            height: 30,
                                            borderRadius: 999,
                                            border: "none",
                                            background: "transparent",
                                            cursor: "pointer",
                                            fontSize: 18,
                                            lineHeight: 1,
                                            color: "#17140F",
                                          },
                                          children: d < 0 ? "âˆ’" : "+",
                                        }),
                                      ],
                                    },
                                    d,
                                  ),
                                ),
                              }),
                              _jsx("button", {
                                type: "button",
                                onClick: () => setQty(it.id, -it.qty),
                                style: {
                                  border: "none",
                                  background: "transparent",
                                  cursor: "pointer",
                                  fontSize: 14,
                                  opacity: 0.55,
                                  textDecoration: "underline",
                                  font: "inherit",
                                  color: "#17140F",
                                },
                                children: "Remove",
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  },
                  it.id,
                ),
              ),
            ],
          }),
          items.length > 0 &&
            _jsxs("div", {
              style: {
                padding: "20px 28px 28px",
                borderTop: "1px solid rgba(23,20,15,0.08)",
              },
              children: [
                _jsxs("div", {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 18,
                    fontWeight: 600,
                    marginBottom: 6,
                  },
                  children: [
                    _jsx("span", { children: "Subtotal" }),
                    _jsx("span", {
                      style: { fontVariantNumeric: "tabular-nums" },
                      children: money(currency, total),
                    }),
                  ],
                }),
                _jsx("div", {
                  style: { fontSize: 13, opacity: 0.55, marginBottom: 18 },
                  children: note,
                }),
                _jsxs("button", {
                  type: "button",
                  disabled: true,
                  style: {
                    width: "100%",
                    height: 56,
                    borderRadius: 999,
                    border: "none",
                    background: "#17140F",
                    color: "#F7F3EC",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    fontFamily: "inherit",
                    fontWeight: 600,
                    fontSize: 16,
                  },
                  children: [
                    checkout,
                    _jsx("svg", {
                      width: "16",
                      height: "16",
                      viewBox: "0 0 16 16",
                      fill: "none",
                      "aria-hidden": true,
                      children: _jsx("path", {
                        d: "M3 8h10M9 4l4 4-4 4",
                        stroke: "currentColor",
                        strokeWidth: "1.8",
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }),
                    }),
                  ],
                }),
              ],
            }),
        ],
      }),
    ],
  });
  return _jsxs(_Fragment, {
    children: [
      _jsx("style", { children: RM_CSS }),
      _jsxs("button", {
        ref: triggerRef,
        "data-rm": "",
        type: "button",
        onClick: (event) => openDrawer(event.currentTarget),
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        "aria-label": `${label}, ${count} items`,
        style: {
          display: "flex",
          alignItems: "center",
          gap: 10,
          height: 44,
          padding: "0 6px 0 18px",
          borderRadius: 999,
          border: "none",
          background: fill,
          color: text,
          fontFamily: fam(font),
          fontSize: 15,
          fontWeight: 600,
          cursor: "pointer",
          ...style,
        },
        children: [
          props.iconOnly ? _jsx(ShoppingBag, { size: 22, "aria-hidden": true }) : label,
          _jsx("span", {
            style: {
              minWidth: 32,
              height: 32,
              padding: "0 8px",
              borderRadius: 999,
              background: badge,
              color: badgeText,
              display: "grid",
              placeItems: "center",
              fontSize: 13,
              fontVariantNumeric: "tabular-nums",
              transform: bump ? "scale(1.25)" : "scale(1)",
              transition: "transform 0.6s cubic-bezier(0.34, 1.8, 0.64, 1)",
            },
            children: count,
          }),
        ],
      }),
      mounted && typeof document !== "undefined"
        ? createPortal(drawer, document.body)
        : null,
    ],
  });
}
BagButton.displayName = "Bag Button";

