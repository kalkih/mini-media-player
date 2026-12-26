import { customElement, property, state } from 'lit/decorators.js';
import type Player from '../model';
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { stack } from '../styles';

const convertProgress = (duration: number): string => {
  const total = Math.floor(Math.abs(duration));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  return (hours ? [hours, minutes, seconds] : [minutes, seconds])
    .map(value => String(value).padStart(2, '0')).join(':');
};

@customElement('mmp-progress')
export class MiniMediaPlayerProgress extends LitElement {
  @property({ attribute: false }) player!: Player;
  @state() private seekProgress?: number;
  private tracker?: number;

  connectedCallback() {
    super.connectedCallback();
    this.syncTimer();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.tracker);
    this.tracker = undefined;
    this.seekProgress = undefined;
  }

  willUpdate(changed: PropertyValues) {
    if (changed.has('player')) this.syncTimer();
  }

  syncTimer() {
    if (!this.isConnected || !this.player?.isPlaying || !this.player.hasProgress) {
      clearInterval(this.tracker);
      this.tracker = undefined;
      this.seekProgress = undefined;
    } else {
      this.tracker ??= setInterval(() => this.requestUpdate(), 1000);
    }
  }

  handleSeek(ev: Event) {
    this.seekProgress = undefined;
    this.player.seek(ev, Number((ev.currentTarget as HTMLInputElement).value));
  }

  render() {
    const { progress } = this.player.config;
    const showTime = progress === 'time' || progress === 'remaining';
    // Keep the same layout while the player is between tracks.
    if (!this.player.hasProgress) {
      return html`
        ${showTime ? html`<div class="duration"></div>` : nothing}
        <div class="track"></div>
      `;
    }

    const duration = this.player.attributes.media_duration ?? 0;
    const position = this.seekProgress ?? Math.max(0, Math.min(this.player.progress, duration));
    return html`
      ${showTime ? html`
        <div class="duration">
          <span>${convertProgress(position)}</span>
          <div>
            ${progress === 'remaining'
              ? html`<span class="remaining">-${convertProgress(duration - position)} | </span>`
              : nothing}
            ${convertProgress(duration)}
          </div>
        </div>
      ` : nothing}
      <ha-slider
        min="0"
        .max=${duration || 1}
        .disabled=${!this.player.canSeek}
        step="0.1"
        .withTooltip=${false}
        .value=${position}
        aria-label=${this.player.hass.localize('ui.card.media_player.track_position') || 'Track position'}
        ?paused=${!this.player.isPlaying}
        @click=${(ev: Event) => ev.stopPropagation()}
        @input=${(ev: Event) => { this.seekProgress = Number((ev.currentTarget as HTMLInputElement).value); }}
        @change=${this.handleSeek}
        @pointercancel=${() => { this.seekProgress = undefined; }}
      ></ha-slider>
    `;
  }

  static styles = css`
    :host {
      ${stack}
      pointer-events: none;
      /* Keep the slider's extended touch target clear of the controls above. */
      clip-path: inset(calc(-1 * var(--mmp-gap)) 0 0);
    }
    .track,
    ha-slider {
      block-size: var(--mmp-progress-height);
    }
    ha-slider {
      display: flow-root;
      width: 100%;
      min-width: 0;
      min-inline-size: 0;
      pointer-events: auto;
      --ha-slider-track-size: var(--mmp-progress-height);
      --ha-slider-track-color: rgba(100, 100, 100, 0.15);
      --ha-slider-indicator-color: var(--mmp-accent-color);
    }
    ha-slider[paused] {
      --ha-slider-indicator-color: var(--disabled-text-color);
    }
    ha-slider::part(indicator) {
      transition: background-color var(--mmp-fade, 0s);
    }
    ha-slider::part(thumb) {
      display: none;
    }
    ha-slider::part(track) {
      border-radius: 0;
    }
    ha-slider::part(slider):focus-visible {
      outline: var(--wa-focus-ring);
    }
    .duration {
      display: flex;
      justify-content: space-between;
      font-size: 0.8em;
      min-block-size: 1lh;
      padding-inline: var(--mmp-padding);
    }
    .remaining {
      opacity: 0.5;
    }
  `;
}
