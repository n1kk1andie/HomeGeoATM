"use client";

import { useEffect, useRef, useState } from "react";

type Item = { href: string; label: string; on?: boolean };

/**
 * The page links for phones and narrow tablets, where the header's link row is
 * hidden: a menu button that opens the same links in a panel under the header.
 */
export default function NavMenu({ items, label }: { items: Item[]; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="nav-menu" ref={box}>
      <button type="button" className="btn btn-outline nav-menu-btn" aria-expanded={open} aria-controls="nav-menu-panel" aria-label={label} onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav id="nav-menu-panel" className="nav-menu-panel" aria-label={label}>
          {items.map((i) => (
            <a key={i.href} href={i.href} className={i.on ? "on" : ""} onClick={() => setOpen(false)}>
              {i.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
