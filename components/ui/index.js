"use client";
import React, { useEffect, useRef, useState } from "react";
import { Plus, X, LoaderCircle, Check } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { readMotionMs } from "./motion";

export function Logo({ compact = false }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="13" fill="#111" />
        <circle cx="15" cy="20" r="8" fill="#f5c542" />
        <circle cx="26" cy="20" r="8" fill="white" />
      </svg>
      {!compact && <b>{BRAND}</b>}
    </span>
  );
}
export function Button({
  children,
  variant = "black",
  icon: Icon,
  className = "",
  ...props
}) {
  const Tag = props.href ? "a" : "button";
  const [state, setState] = useState("idle");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const handleClick = async (event) => {
    if (busy.current || state !== "idle" || !props.onClick) return;
    const result = props.onClick(event);
    if (!result || typeof result.then !== "function") return;
    busy.current = true;
    setPending(true);
    const started = performance.now();
    const reveal = setTimeout(() => setState("loading"), readMotionMs("--loading-btn-delay", 300));
    timers.current.push(reveal);
    try {
      const success = await result;
      clearTimeout(reveal);
      setPending(false);
      if (success === false) {
        busy.current = false;
        setState("idle");
        return;
      }
      const remaining = readMotionMs("--loading-btn-min", 500) - (performance.now() - started);
      if (remaining > 0) await new Promise((resolve) => {
        timers.current.push(setTimeout(resolve, remaining));
      });
      setState("done");
      timers.current.push(setTimeout(() => { setState("idle"); busy.current = false; }, readMotionMs("--loading-btn-done-hold", 900)));
    } catch {
      clearTimeout(reveal);
      busy.current = false;
      setPending(false);
      setState("idle");
    }
  };
  return (
    <Tag
      className={`button button-${variant} t-press t-loading-btn ${className}`}
      {...props}
      onClick={Tag === "button" ? handleClick : props.onClick}
      data-state={state}
      aria-busy={pending}
      disabled={Tag === "button" ? props.disabled || pending : undefined}
    >
      <span className="t-loading-btn-label">{Icon && <Icon size={17} aria-hidden="true" />}{children}</span>
      <span className="t-loading-btn-icon t-loading-btn-spin" aria-hidden="true"><LoaderCircle size={18} /></span>
      <span className="t-loading-btn-icon t-loading-btn-done" aria-hidden="true"><Check size={18} /></span>
    </Tag>
  );
}
export function Chip({ children, className = "" }) {
  return <span className={`chip ${className}`}>{children}</span>;
}
export function Card({ children, className = "" }) {
  return <div className={`card ${className}`}>{children}</div>;
}
export function DarkCard({ children, className = "" }) {
  return <div className={`card dark-card ${className}`}>{children}</div>;
}
export function Badge({ children, tone = "ok" }) {
  return (
    <span className={`badge badge-${tone}`}>
      <span aria-hidden="true" />
      {children}
    </span>
  );
}
export function Toast({ open, children }) {
  return (
    <div className="toast-host" aria-live="polite">
      <div className={`t-toast ${open ? "is-open" : ""}`} aria-hidden={!open}>
        {children}
      </div>
    </div>
  );
}
export function Segmented({ options, value, onChange, yellow = false }) {
  const activeIndex = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div className={`segmented t-tabs ${yellow ? "yellow" : ""}`} role="group" style={{ "--segment-count": options.length, "--segment-index": activeIndex }}>
      <span className="t-tabs-pill" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? "active" : ""}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function SectionHeading({ eyebrow, first, second, sub }) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>
        {first}
        <br />
        <span>{second}</span>
      </h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}
export function IconChip({ children }) {
  return (
    <span className="icon-chip" aria-hidden="true">
      {children}
    </span>
  );
}
export function Accordion({ items }) {
  return (
    <div className="faq-list">
      {items.map((item, i) => (
        <FaqRow key={item[0]} item={item} i={i} />
      ))}
    </div>
  );
}
function FaqRow({ item, i }) {
  const [open, setOpen] = React.useState(false);
  const id = `faq-${i}`;
  return (
    <div className={`faq-row ${open ? "open" : ""}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span className="mono">{String(i + 1).padStart(2, "0")}</span>
        <strong>{item[0]}</strong>
        <span className="faq-plus">
          {open ? <X size={18} /> : <Plus size={18} />}
        </span>
      </button>
      <div id={id} className="faq-answer" data-open={open} role="region" aria-hidden={!open} inert={!open}>
        <div><p>{item[1]}</p></div>
      </div>
    </div>
  );
}
