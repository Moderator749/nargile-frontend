/**
 * "This visitor's cart has something in it", for the server: the cart lives in
 * localStorage ("nargile-cart"), which a server render cannot read, so /cart
 * used to send an empty frame and draw the page only after hydration — its
 * empty-cart note was the phone's LCP at ~4.8 s (Lighthouse, 2026-12-07).
 * With this cookie absent, /cart is drawn empty by the server straight away.
 *
 * Kept in step twice: before paint on every page (CART_HINT_SCRIPT, like
 * AUTH_HINT_SCRIPT) and on every change of the cart (store/useCartStore).
 * It carries nothing but "1".
 */
export const CART_COOKIE = "nm_cart";
const SET = `${CART_COOKIE}=1; path=/; max-age=2592000; samesite=lax`;
const CLEAR = `${CART_COOKIE}=; path=/; max-age=0; samesite=lax`;
const STORAGE_KEY = "nargile-cart";

export function syncCartHint(filled: boolean): void {
  try {
    const has = document.cookie.split("; ").some((c) => c === `${CART_COOKIE}=1`);
    if (filled !== has) document.cookie = filled ? SET : CLEAR;
  } catch {
    // cookies blocked: /cart waits for the browser's copy, as before
  }
}

/** Inline, pre-paint script for layout.tsx: a cart with lines in localStorage sets the cookie, none clears it. */
export const CART_HINT_SCRIPT = `try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||"null"),f=!!(c&&c.state&&c.state.items&&c.state.items.length),h=document.cookie.indexOf(${JSON.stringify(CART_COOKIE + "=1")})>-1;if(f&&!h)document.cookie=${JSON.stringify(SET)};else if(!f&&h)document.cookie=${JSON.stringify(CLEAR)}}catch(e){}`;
