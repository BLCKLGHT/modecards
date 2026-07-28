"use client";

import { useEffect, useState } from "react";

export function InstallGuide() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const frame = window.requestAnimationFrame(() => setShow(iphone && !standalone));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  if (!show) return null;
  return (
    <details className="install surface">
      <summary>Install on iPhone</summary>
      <ol>
        <li>Open in Safari.</li>
        <li>Tap Share.</li>
        <li>Tap Add to Home Screen.</li>
      </ol>
      <style jsx>{`
        .install { margin-top: 14px; padding: 16px 18px; }
        summary { cursor: pointer; font-weight: 720; }
        ol { margin: 14px 0 2px; padding-left: 22px; color: var(--muted); line-height: 1.7; }
      `}</style>
    </details>
  );
}
