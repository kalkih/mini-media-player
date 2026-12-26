import { customElement, property } from 'lit/decorators.js';
import type Player from '../model';
import type { ResolvedConfig, PlayerModes } from '../config/types';
import { MediaPlayerFeature as Feature } from '../types';
import { LitElement, css, html, nothing } from 'lit';

import { iconButton } from './iconButton';
import { ICON } from '../const';
import { buttonStyles } from '../styles';

@customElement('mmp-media-controls')
export class MiniMediaPlayerMediaControls extends LitElement {
  @property({ attribute: false }) player!: Player;

  label(action: string) {
    return this.player.hass.localize(`ui.card.media_player.${action}`) || action.replaceAll('_', ' ');
  }

  jumpLabel(seconds: number) {
    return new Intl.NumberFormat(this.player.hass.language, {
      style: 'unit', unit: 'second', signDisplay: 'always',
    }).format(seconds);
  }

  render() {
    const { controls, volume, flow } = this.player.config;
    return html`
      ${volume !== 'off' ? this.renderVolControls() : nothing}
      ${controls.length ? html`
        <div class="mmp-media-controls__media" ?flow=${flow}>
          ${controls.map(action => this.renderAction(action))}
        </div>
      ` : nothing}
    `;
  }

  renderVolControls() {
    const { config, attributes } = this.player;
    const vol = Math.round((attributes.volume_level ?? 0) * 100);
    const set = this.player.supportsFeature(Feature.VOLUME_SET);
    const step = this.player.supportsFeature(Feature.VOLUME_STEP);
    const buttons = config.volume === 'buttons' || !set;
    if (!set && !step) return this.renderAction(config.volume_button, true);
    return html`
      <div class="mmp-media-controls__volume" ?buttons=${buttons}>
        ${this.renderAction(config.volume_button, true)}
        ${buttons ? html`
          ${this.button(ICON.VOL_DOWN, 'volume_down', e => this.player.changeVolume(e, -1))}
          ${this.button(ICON.VOL_UP, 'volume_up', e => this.player.changeVolume(e, 1))}
        ` : html`
          <ha-slider
            @change=${this.handleVolumeChange}
            @click=${(e: Event) => e.stopPropagation()}
            ?disabled=${attributes.is_volume_muted}
            min=${config.min_volume}
            max=${config.max_volume}
            .value=${vol}
            step=${config.volume_step || 1}
            aria-label=${this.player.hass.localize('component.media_player.entity_component._.state_attributes.volume_level.name') || 'Volume'}>
          </ha-slider>
        `}
        ${config.show_volume_level ? html`<span class="mmp-media-controls__volume__level">${vol}%</span>` : nothing}
      </div>
    `;
  }

  button(icon: string, label: string, onClick = (event: MouseEvent) => this.player.callService(event, label), active = false) {
    return iconButton(icon, this.label(label), onClick, { active });
  }

  renderAction(action: ResolvedConfig['controls'][number] | PlayerModes['volume_button'], volumeButton = false) {
    const { player } = this;
    const { isPlaying, config, attributes } = player;
    const { is_volume_muted: muted, repeat = 'off', shuffle } = attributes;
    const control = (feature: Feature, icon: string, service: string) =>
      player.supportsFeature(feature) ? this.button(icon, service) : nothing;
    switch (action) {
      case 'previous':
        return control(Feature.PREVIOUS_TRACK, ICON.PREV, 'media_previous_track');
      case 'next':
        return control(Feature.NEXT_TRACK, ICON.NEXT, 'media_next_track');
      case 'play_pause':
      case 'play_stop': {
        if (action === 'play_pause' && !volumeButton && attributes.assumed_state) {
          return html`${control(Feature.PLAY, ICON.PLAY, 'media_play')}${control(Feature.PAUSE, ICON.PAUSE, 'media_pause')}`;
        }
        if (!isPlaying) return control(Feature.PLAY, ICON.PLAY, 'media_play');
        return action === 'play_stop'
          ? control(Feature.STOP, ICON.STOP, 'media_stop')
          : control(Feature.PAUSE, ICON.PAUSE, 'media_pause');
      }
      case 'stop':
        return control(Feature.STOP, ICON.STOP, 'media_stop');
      case 'mute':
        if (!player.supportsFeature(Feature.VOLUME_MUTE)) return nothing;
        return this.button(muted ? ICON.MUTED : ICON.VOLUME, muted ? 'media_volume_unmute' : 'media_volume_mute', e => player.toggleMute(e));
      case 'shuffle':
        if (!player.supportsFeature(Feature.SHUFFLE_SET)) return nothing;
        return this.button(ICON.SHUFFLE, 'shuffle_set', e => player.toggleShuffle(e), shuffle);
      case 'repeat':
        if (!player.supportsFeature(Feature.REPEAT_SET)) return nothing;
        return this.button(ICON.REPEAT[repeat], 'repeat_set', e => player.toggleRepeat(e), repeat !== 'off');
      case 'jump_backward':
        return this.renderJump(-config.jump);
      case 'jump_forward':
        return this.renderJump(config.jump);
      default:
        return nothing;
    }
  }

  renderJump(amount: number) {
    if (!this.player.canSeek) return nothing;
    return iconButton(amount > 0 ? ICON.FAST_FORWARD : ICON.REWIND, this.jumpLabel(amount),
      e => this.player.seek(e, this.player.progress + amount));
  }

  handleVolumeChange(ev: Event) {
    const vol = Number((ev.currentTarget as HTMLInputElement).value) / 100;
    this.player.setVolume(ev, vol);
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: flex;
        width: 100%;
        justify-content: space-between;
        align-items: center;
      }
      .mmp-media-controls__volume,
      .mmp-media-controls__media {
        display: flex;
        justify-content: space-between;
      }
      ha-slider {
        flex: 1;
        max-width: none;
        min-width: 0;
        min-inline-size: 0;
        width: var(--mmp-unit);
        margin: 0 5px;
        padding-block: 0;
        color: var(--primary-text-color);
      }
      ha-slider::part(indicator), ha-slider::part(thumb) {
        transition: background-color var(--mmp-fade, 0s);
      }
      .mmp-media-controls__volume {
        flex: 1 0 auto;
        align-items: center;
      }
      .mmp-media-controls__volume:not([buttons]) {
        min-height: var(--mmp-unit);
      }
      .mmp-media-controls__volume:not([buttons]) > ha-button {
        --ha-icon-button-size: calc(var(--mmp-unit) * 0.9 + var(--mmp-core-inset, 0px) * 2);
        flex: 0 0 var(--ha-icon-button-size);
        min-width: 0;
        /* Keep the slider aligned with the title after centering the mute icon. */
        margin-inline-end: calc(var(--mmp-unit) / 4 - var(--mmp-core-inset, 0px) - 5px);
      }
      .mmp-media-controls__volume[buttons] {
        justify-content: flex-start;
      }
      .mmp-media-controls__media {
        --ha-icon-button-size: var(--mmp-button-size);
        flex: 0 1 auto;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: thin;
        margin-inline-start: auto;
      }
      .mmp-media-controls__media[flow]:only-child {
        flex-grow: 1;
      }
    `,
  ];
}
