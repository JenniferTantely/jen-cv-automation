"use client";

import { useEffect, useState } from "react";
import { A4_HEIGHT_MM, overflowMm } from "./overflow";

/**
 * Development helper: warns while you edit the YAML when the resume no longer fits on one
 * A4 page. It is not rendered in production and never printed. The PDF build stays the
 * real guard and fails on more than one page.
 */
export function OverflowWarning() {
  const [excess, setExcess] = useState(0);

  useEffect(() => {
    const sheet = document.querySelector(".resume");
    if (!sheet) return;

    const measure = () => setExcess(overflowMm(sheet.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  if (process.env.NODE_ENV === "production" || excess === 0) return null;

  return (
    <p
      role="alert"
      className="fixed inset-x-0 top-0 z-10 bg-red-700 px-4 py-2 text-center text-sm font-semibold text-white print:hidden"
    >
      This resume is {excess} mm over one A4 page ({A4_HEIGHT_MM} mm). Shorten the text, or the PDF
      build will fail.
    </p>
  );
}
