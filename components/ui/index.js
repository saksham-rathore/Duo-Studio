"use client";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Plus, X } from "lucide-react";
import { BRAND } from "@/lib/brand";

export function Logo({ compact = false }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="13" fill="#111" />
        <circle cx="15" cy="20" r="8" fill="#f6c343" />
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
  return (
    <Tag className={`button button-${variant} ${className}`} {...props}>
      {Icon && <Icon size={17} aria-hidden="true" />}
      {children}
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
export function Segmented({ options, value, onChange, yellow = false }) {
  return (
    <div className="segmented" role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={
            value === o.value ? `active ${yellow ? "yellow" : ""}` : ""
          }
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
  const reduce = useReducedMotion();
  return (
    <div className="faq-list">
      {items.map((item, i) => (
        <FaqRow key={item[0]} item={item} i={i} reduce={reduce} />
      ))}
    </div>
  );
}
function FaqRow({ item, i, reduce }) {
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
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            role="region"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? {} : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
          >
            <p>{item[1]}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
import React from "react";
