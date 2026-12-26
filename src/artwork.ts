import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type Player from './model';
import colorsFromPicture from './utils/colorGenerator';

export const ARTWORK_FADE_MS = 360;
const MISSING_ARTWORK_MS = 750;

interface Cover {
  image: HTMLImageElement;
  content?: string;
  foreground?: string;
  background?: string;
}

export default class Artwork implements ReactiveController {
  private pending?: HTMLImageElement;
  private source?: string;
  private adaptive = false;
  private missingTimer?: number;
  private fadeTimer?: number;
  current?: Cover;
  layers: Cover[] = [];

  constructor(private host: ReactiveControllerHost) {
    host.addController(this);
  }

  get transitioning() {
    return this.fadeTimer !== undefined;
  }

  update(player?: Player) {
    const source = player?.picture;
    const config = player?.config;
    const adaptive = config?.artwork === 'material' || Boolean(config?.adaptive_color && config.artwork.includes('cover'));
    const content = player?.attributes.media_content_type;
    const state = player?.entity.state;
    const wait = state && state !== 'off' && state !== 'unavailable' && config?.artwork !== 'off';
    if (source === this.source && adaptive === this.adaptive) {
      if (!wait && this.missingTimer !== undefined) this.transition();
      if (source && content && this.current && !this.pending) this.current.content = content;
      return;
    }

    this.cancelPending();
    this.source = source;
    this.adaptive = adaptive;
    if (source) {
      void this.load(source, adaptive, content);
    } else if (wait && this.current) {
      // Players can briefly omit the picture between tracks.
      this.missingTimer = window.setTimeout(() => this.transition(), MISSING_ARTWORK_MS);
    } else {
      this.transition();
    }
  }

  private async load(source: string, adaptive: boolean, content?: string): Promise<void> {
    const image = new Image();
    this.pending = image;
    image.alt = '';
    if (adaptive) image.crossOrigin = 'anonymous';
    image.src = source;
    try {
      await image.decode();
    } catch {
      if (image !== this.pending) return;
      // Cross-origin artwork may still be displayable without access to its pixels.
      if (adaptive) return this.load(source, false, content);
      this.transition();
      return;
    }

    const cover: Cover = { image, content };
    if (adaptive && image === this.pending) {
      try {
        [cover.foreground, cover.background] = await colorsFromPicture(image);
      } catch {
        // Keep the theme colors if the image has no usable palette.
      }
    }
    if (image === this.pending) this.transition(cover);
  }

  private cancelPending() {
    clearTimeout(this.missingTimer);
    this.missingTimer = undefined;
    if (this.pending && !this.pending.complete) this.pending.removeAttribute('src');
    this.pending = undefined;
  }

  private transition(cover?: Cover) {
    this.cancelPending();
    if (this.current === cover) return;
    this.current = cover;
    // Keep an interrupted crossfade underneath the new image, bounded during rapid skips.
    if (cover) this.layers = [...this.layers.slice(-2), cover];
    clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.layers = cover ? [cover] : [];
      this.fadeTimer = undefined;
      this.host.requestUpdate();
    }, ARTWORK_FADE_MS + 50);
    this.host.requestUpdate();
  }

  hostDisconnected() {
    this.clear();
  }

  clear() {
    this.cancelPending();
    clearTimeout(this.fadeTimer);
    this.fadeTimer = this.source = this.current = undefined;
    this.layers = [];
  }
}
