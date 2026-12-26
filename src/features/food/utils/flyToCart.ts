/** "Item jumps out of the card and drops into the cart" animation for the ADD button. Pure DOM, no dependencies. */
export function flyToCart(button: HTMLElement, src?: string) {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const card = button.closest('[data-dish-card]') as HTMLElement | null;
  const img = card?.querySelector('img') as HTMLImageElement | null;
  const from = (img || button).getBoundingClientRect();
  const size = 64;
  const sx = from.left + from.width / 2 - size / 2;
  const sy = from.top + from.height / 2 - size / 2;

  // Cart bar appears only after the first add, so aim at its bag icon when it exists, else at where it will appear.
  const target = document.querySelector('[data-cart-target]') as HTMLElement | null;
  let tx: number, ty: number;
  if (target) { const r = target.getBoundingClientRect(); tx = r.left + r.width / 2 - size / 2; ty = r.top + r.height / 2 - size / 2; }
  else { const barW = Math.min(406, window.innerWidth - 24); tx = window.innerWidth / 2 - barW / 2 + 32 - size / 2; ty = window.innerHeight - 80 - 31 - size / 2; }

  const el = document.createElement('img');
  el.src = src || img?.src || '';
  el.alt = '';
  Object.assign(el.style, { position: 'fixed', left: `${sx}px`, top: `${sy}px`, width: `${size}px`, height: `${size}px`, objectFit: 'cover', borderRadius: '50%',
    border: '3px solid #fff', boxShadow: '0 8px 24px rgba(255,107,0,.45)', zIndex: '9999', pointerEvents: 'none', willChange: 'transform' });
  if (!el.src) { el.style.background = '#FF6B00'; }
  document.body.appendChild(el);

  const dx = tx - sx, dy = ty - sy, lift = Math.min(90, Math.abs(dy) * 0.35 + 30);
  const anim = el.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0 },
    { transform: `translate(${dx * 0.35}px, ${-lift}px) scale(1.15)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
    { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0.85, offset: 1 },
  ], { duration: 650, easing: 'cubic-bezier(.4,0,.8,.6)' });
  const done = () => {
    el.remove();
    const bar = document.querySelector('[data-cart-target]') as HTMLElement | null;
    bar?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
  };
  anim.onfinish = done; anim.oncancel = done;
}
