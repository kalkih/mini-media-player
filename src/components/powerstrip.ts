import { customElement, property } from 'lit/decorators.js';
import type Player from '../model';
import { LitElement, css, html, nothing } from 'lit';

import './playerPicker';
import './mediaControls';

import { iconButton } from './iconButton';
import { ICON } from '../const';
import { hasGroupButton } from '../config/config';
import { buttonStyles, ellipsis } from '../styles';
import t from '../translations';
import { MediaPlayerFeature } from '../types';
import { showMediaBrowser } from '../utils/mediaPlayer';

@customElement('mmp-powerstrip')
export class MiniMediaPlayerPowerstrip extends LitElement {
  @property({ attribute: false }) player!: Player;
  @property({ type: Boolean }) groupVisible = false;

  get hasControls() {
    const { collapse, controls, volume } = this.player.config;
    return this.player.isActive && collapse && (controls.length > 0 || volume !== 'off');
  }

  private showButton(button: 'media_browser' | 'source' | 'sound_mode') {
    const mode = this.player.config[button];
    return mode === 'always' || (mode === 'auto' && this.player.isActive);
  }

  renderPicker(attribute: 'source' | 'sound_mode') {
    const { attributes, config, hass, entity } = this.player;
    const values = attributes[`${attribute}_list`];
    if (!values?.length || !this.showButton(attribute)) return nothing;
    const source = attribute === 'source';
    const label = hass.localize(`ui.card.media_player.${attribute}`) || (source ? 'Source' : 'Sound mode');
    const items = values.map(id => ({
      id,
      primary: hass.formatEntityAttributeValue?.(entity, attribute, id) || id,
    }));
    return html`
      <mmp-player-picker
        .hass=${hass}
        .label=${label}
        .items=${items}
        .value=${attributes[attribute]}
        .icon=${source ? ICON.SOURCE : ICON.SOUND_MODE}
        .full=${config[`show_${attribute}_name`]}
        @change=${(ev: CustomEvent<string>) => this.player.select(ev, attribute, ev.detail)}
      ></mmp-player-picker>
    `;
  }

  render() {
    const { config, hass, entity, canGroup, idle, powerAction } = this.player;
    if (entity.state === 'unavailable' && config.show_state)
      return html`
        <span class="label">${hass.formatEntityState?.(entity) || hass.localize('state.default.unavailable') || 'Unavailable'}</span>
      `;

    return html`
      ${idle ? this.renderIdleView() : nothing}
      ${this.hasControls
        ? html`<mmp-media-controls
            .player=${this.player}
            ?volume=${config.volume !== 'off'}
          ></mmp-media-controls>`
        : nothing}
      ${this.showButton('media_browser') && this.player.supportsFeature(MediaPlayerFeature.BROWSE_MEDIA)
        ? iconButton(ICON.BROWSE_MEDIA, hass.localize('ui.card.media_player.browse_media'), ev => {
            ev.stopPropagation();
            showMediaBrowser(this, this.player);
          }, { className: 'large' })
        : nothing}
      ${this.renderPicker('source')}
      ${this.renderPicker('sound_mode')}
      ${canGroup && hasGroupButton(config.speaker_group.display)
        ? iconButton(config.speaker_group.icon || ICON.GROUP, t(hass, 'title.speaker_management'),
            this.handleGroupClick, { active: this.groupVisible, inactive: !this.player.isGrouped, className: 'group-button' })
        : nothing}
      ${powerAction
        ? iconButton(ICON.POWER, hass.localize('ui.card.media_player.power'),
            e => this.player.callService(e, powerAction), { className: 'large' })
        : nothing}
    `;
  }

  handleGroupClick(ev: Event) {
    ev.stopPropagation();
    this.dispatchEvent(new CustomEvent('toggleGroupList'));
  }

  renderIdleView() {
    const { config, hass, entity } = this.player;
    if (entity.state === 'paused' && config.controls.includes('play_pause') && this.player.supportsFeature(MediaPlayerFeature.PLAY)) {
      return iconButton(ICON.PLAY, hass.localize('ui.card.media_player.media_play'),
        e => this.player.callService(e, 'media_play'));
    }
    return config.show_state
      ? html`<span class="label">${hass.localize('ui.card.media_player.idle') || 'Idle'}</span>`
      : nothing;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: flex;
        align-items: center;
      }
      .label {
        ${ellipsis}
        margin-inline: var(--mmp-gap);
      }
      mmp-media-controls {
        min-width: 0;
        line-height: initial;
      }
      :host(:not([flow])) mmp-media-controls[volume] {
        max-width: calc(var(--mmp-unit) * 5);
      }
      .large,
      mmp-player-picker {
        --ha-icon-button-size: var(--mmp-button-size);
      }
      .group-button {
        --mdc-icon-size: calc(var(--mmp-unit) * 0.5);
      }
    `,
  ];
}
