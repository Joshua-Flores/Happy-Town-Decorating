import { onScopeDispose, readonly, ref, type Ref } from 'vue';

/** Safari had its own names for this until version 16.4, and older iPads still do. */
type OldDocument = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type OldElement = HTMLElement & { webkitRequestFullscreen?: () => void };

/** Fills the whole screen with the game. `can` is false where the browser doesn't allow it, such as Safari on an iPhone. */
export function useFullScreen(): { can: boolean; full: Readonly<Ref<boolean>>; toggle: () => void } {
  const page: OldDocument = document, all: OldElement = document.documentElement; // all of it, so the buttons and cards come along
  const now = () => !!(page.fullscreenElement ?? page.webkitFullscreenElement), full = ref(now()), look = () => { full.value = now(); };
  const events = ['fullscreenchange', 'webkitfullscreenchange'];
  for (const e of events) page.addEventListener(e, look); // it can also be left with Esc
  onScopeDispose(() => { for (const e of events) page.removeEventListener(e, look); });
  const toggle = () => {
    const done = now() ? (page.exitFullscreen ? page.exitFullscreen() : page.webkitExitFullscreen?.()) : all.requestFullscreen ? all.requestFullscreen() : all.webkitRequestFullscreen?.();
    done?.catch(() => { /* the browser said no, so everything stays as it is */ });
  };
  return { can: !!(page.fullscreenEnabled ?? page.webkitFullscreenEnabled), full: readonly(full), toggle };
}
