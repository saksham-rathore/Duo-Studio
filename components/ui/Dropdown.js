"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { motionValues, readMotionMs } from "./motion";

export function useDropdownMotion() {
  const [phase, setPhase] = useState("");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function open() {
    clearTimeout(timer.current);
    setPhase("is-open");
  }

  function close() {
    if (phase !== "is-open") return;
    setPhase("is-closing");
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => setPhase(""),
      readMotionMs("--dropdown-close-dur", motionValues.quick * 1000),
    );
  }

  function toggle() {
    if (phase === "is-open") close();
    else open();
  }

  return { phase, isOpen: phase === "is-open", open, close, toggle };
}

export function SelectMenu({ label, value, options, onChange, align = "left" }) {
  const { phase, isOpen, open, close, toggle } = useDropdownMotion();
  const id = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => optionRefs.current[selectedIndex]?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      close();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const current = optionRefs.current.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0
        : event.key === "End" ? options.length - 1
          : event.key === "ArrowDown" ? (current + 1) % options.length
            : (current < 0 ? options.length - 1 : current - 1 + options.length) % options.length;
      optionRefs.current[next]?.focus();
    } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const current = optionRefs.current.indexOf(document.activeElement);
      const next = options.findIndex((option, index) =>
        index > current && option.label.toLowerCase().startsWith(event.key.toLowerCase()));
      const wrapped = options.findIndex((option) =>
        option.label.toLowerCase().startsWith(event.key.toLowerCase()));
      optionRefs.current[next < 0 ? wrapped : next]?.focus();
    }
  }

  return (
    <div className="device-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="device-menu-trigger"
        aria-label={`${label}: ${options[selectedIndex]?.label || options[0]?.label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={toggle}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            open();
          }
        }}
      >
        <span>{options[selectedIndex]?.label || options[0]?.label}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      <div
        id={id}
        className={`device-menu-popover t-dropdown ${phase}`}
        data-origin={align === "right" ? "top-right" : "top-left"}
        data-align={align}
        role="menu"
        aria-label={label}
        aria-hidden={!isOpen}
        inert={!isOpen}
        onKeyDown={onKeyDown}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => { optionRefs.current[index] = element; }}
            type="button"
            role="menuitemradio"
            aria-checked={option.value === value}
            className="device-menu-option"
            title={option.label}
            onClick={() => {
              onChange(option.value);
              close();
              triggerRef.current?.focus();
            }}
          >
            <span>{option.label}</span>
            {option.value === value && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
