import type Player from '../model';
import { navigate } from './handleClick';

export async function loadMediaPlayerElement(tag: 'ha-generic-picker' | 'more-info-media_player') {
  if (customElements.get(tag)) return;
  const helpers = await window.loadCardHelpers();
  helpers.importMoreInfoControl('media_player');
  await customElements.whenDefined(tag);
}

export async function showMediaBrowser(host: HTMLElement, { hass, entity, id }: Player) {
  const tag = 'more-info-media_player';
  await loadMediaPlayerElement(tag);
  if (!host.isConnected) return;

  // Forward HA's own lazy dialog import and playback callback without mounting More Info.
  const control = document.createElement(tag) as HTMLElement & { _showBrowseMedia?(): void };
  if (!control._showBrowseMedia) return navigate(`/media-browser/${id}`);
  Object.assign(control, { hass, stateObj: entity });
  control.addEventListener('show-dialog', (ev) => {
    host.dispatchEvent(new CustomEvent('show-dialog', {
      bubbles: true, composed: true, detail: (ev as CustomEvent).detail,
    }));
  });
  control._showBrowseMedia();
}
