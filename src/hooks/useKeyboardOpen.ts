"use client";

import { useEffect, useState } from "react";

import { keyboardOpen, takesKeyboard } from "@/lib/keyboardOpen";

/** Whether the phone's keyboard is up (lib/keyboardOpen), for a bar at the foot of the screen to step aside. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    let width = window.innerWidth;
    let tallest = 0;
    const read = () => {
      // Pinch-zoom shrinks the visual viewport too: undone by its scale.
      const height = view.height * view.scale;
      if (window.innerWidth !== width) {
        width = window.innerWidth; // turned: measured afresh
        tallest = 0;
      }
      tallest = Math.max(tallest, height, window.innerHeight);
      const field = document.activeElement;
      setOpen(keyboardOpen(height, tallest, !!field && takesKeyboard(field.tagName, field.getAttribute("type") ?? "")));
    };
    read();
    view.addEventListener("resize", read);
    document.addEventListener("focusin", read);
    document.addEventListener("focusout", read);
    return () => {
      view.removeEventListener("resize", read);
      document.removeEventListener("focusin", read);
      document.removeEventListener("focusout", read);
    };
  }, []);
  return open;
}
