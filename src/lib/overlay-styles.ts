/**
 * How everything that opens over the page looks and moves. Same values as the auth app and Spend:
 * small things open in 150 ms and close in 100 ms, side panels take 250 ms.
 * All of them share one layer, so whatever opens last is on top.
 */
export const OVERLAY_LAYER = 'z-[110]';

const FADE =
  'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0';

/** Dark background behind a modal or panel. */
export const OVERLAY_BACKDROP = `fixed inset-0 ${OVERLAY_LAYER} bg-black/50 ${FADE} data-[state=open]:duration-150 data-[state=closed]:duration-100`;

/** Box in the middle of the screen. */
export const OVERLAY_MODAL = `fixed left-1/2 top-1/2 ${OVERLAY_LAYER} max-h-[min(90dvh,900px)] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[2px] border border-black/[0.08] bg-white text-foreground outline-none ${FADE} data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:duration-150 data-[state=closed]:duration-100`;

/** Dropdowns, menus and small popups that open from a button or field. */
export const OVERLAY_POPUP = `${OVERLAY_LAYER} rounded-[2px] border border-black/[0.08] bg-white text-foreground shadow-[0_2px_8px_rgba(0,0,0,0.08)] outline-none ${FADE} data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=open]:duration-150 data-[state=closed]:duration-100`;

/** One row in a dropdown or menu. */
export const OVERLAY_ITEM = 'rounded-[2px] px-3 py-2 text-sm outline-none';

type OutsideEvent = { target: EventTarget | null; detail?: { originalEvent?: Event }; preventDefault(): void };

/** Closing a message must not also close the modal or panel under it. */
export function keepOpenForToasts(event: OutsideEvent): void {
  const target = (event.detail?.originalEvent?.target ?? event.target) as Element | null;
  if (target?.closest?.('[data-sonner-toaster]')) event.preventDefault();
}

/** Focus starts on the panel itself: on the first button it would show an outline nobody asked for. */
export function focusPanel(event: Event): void {
  event.preventDefault();
  (event.currentTarget as HTMLElement | null)?.focus();
}
