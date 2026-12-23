/**
 * Whether a phone's on-screen keyboard is up, from what the browser does show:
 * the visible height while a text field has the cursor. iOS Safari and Chrome
 * shrink only the visual viewport, in-app browsers the page itself; either way
 * the visible height falls well below the tallest seen at this width. The
 * cursor alone does not count: a field focused by the page (the first missing
 * one) opens no keyboard on iOS.
 */
const KEYBOARD_MIN_PX = 140;

export function keyboardOpen(visibleHeight: number, tallestHeight: number, typing: boolean): boolean {
  return typing && tallestHeight - visibleHeight > KEYBOARD_MIN_PX;
}

const NOT_TYPED = ["checkbox", "radio", "button", "submit", "reset", "file", "range", "color", "hidden", "image"];

/** A field the keyboard (or, on iOS, a list's picker) comes up for. */
export function takesKeyboard(tag: string, type = ""): boolean {
  const name = tag.toLowerCase();
  return name === "textarea" || name === "select" || (name === "input" && !NOT_TYPED.includes(type.toLowerCase()));
}
