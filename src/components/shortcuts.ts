import { customElement, property } from 'lit/decorators.js';
import type Player from '../model';
import type { Shortcut } from '../config/types';
import { LitElement, css, html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

import './playerPicker';

import { ellipsis, buttonStyles } from '../styles';
import t from '../translations';

@customElement('mmp-shortcuts')
export class Shortcuts extends LitElement {
  @property({ attribute: false }) player!: Player;

  render() {
    const { buttons, list, columns = 2 } = this.player.config.shortcuts;

    const grid = buttons?.length ? html`
      <div class="mmp-shortcuts__buttons" style=${styleMap({ '--columns': columns })}>
        ${buttons.map(item => html`
          <ha-button
            class="mmp-shortcuts__button"
            appearance="filled"
            variant="neutral"
            aria-label=${item.name || item.id}
            style=${styleMap({ '--mmp-button-cover': item.cover ? `url("${item.cover}")` : undefined })}
            ?data-active=${this.isActive(item)}
            @click=${(e: MouseEvent) => this.handleShortcut(e, item)}
          >
            <div>
              ${item.icon ? html`<ha-icon .icon=${item.icon}></ha-icon>` : nothing}
              ${item.image ? html`<img src=${item.image} alt="">` : nothing}
              ${item.name ? html`<span>${item.name}</span>` : nothing}
            </div>
          </ha-button>`)}
      </div>
    ` : nothing;

    return html`
      ${grid}
      ${list?.length ? this.renderList(list) : nothing}
    `;
  }

  isActive({ type, id }: Shortcut) {
    const attribute = this.player.config.shortcuts.attribute || (['source', 'sound_mode'].includes(type) && type);
    return Boolean(attribute && this.player.attributes[attribute] === id);
  }

  renderList(list: Shortcut[]) {
    // Different shortcuts can call the same service with different data.
    const items = list.map(({ id, name, icon }, index) => ({
      id: String(index),
      primary: name || String(id),
      icon,
    }));
    const selected = list.findIndex(item => this.isActive(item));
    return html`
      <mmp-player-picker
        .hass=${this.player.hass}
        .items=${items}
        .label=${this.player.config.shortcuts.label ?? t(this.player.hass, 'editor.shortcuts')}
        .value=${items[selected]?.id}
        @change=${(ev: CustomEvent<string>) => this.handleShortcut(ev, list[Number(ev.detail)])}
      ></mmp-player-picker>
    `;
  }

  handleShortcut(ev: Event, { type, id, data }: Shortcut) {
    const { player } = this;
    if (type === 'source' || type === 'sound_mode') return player.select(ev, type, id);
    if (type === 'service') {
      ev.stopPropagation();
      const [domain, service] = id.split('.');
      player.hass.callService(domain, service, data ?? {});
      return;
    }
    player.callService(ev, 'play_media', { media_content_type: type, media_content_id: id });
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        --shortcut-gap: var(--ha-space-2, 8px);
        flex-direction: column;
      }
      :host,
      .mmp-shortcuts__buttons {
        display: flex;
        gap: var(--shortcut-gap);
      }
      .mmp-shortcuts__buttons {
        box-sizing: border-box;
        flex-wrap: wrap;
      }
      ha-button.mmp-shortcuts__button {
        margin: 0;
        min-width: calc((100% + var(--shortcut-gap)) / var(--columns) - var(--shortcut-gap));
        flex: 1;
      }
      .mmp-shortcuts__button[data-active] {
        --wa-color-fill-normal: var(--mmp-active-color);
      }
      .mmp-shortcuts__button::part(base) {
        background-image: var(--mmp-button-cover, none);
        background-size: cover;
        background-position: center;
      }
      .mmp-shortcuts__button::part(label) {
        flex: 1;
        min-width: 0;
      }
      .mmp-shortcuts__button > div {
        display: flex;
        justify-content: center;
        gap: var(--ha-space-1, 4px);
        align-items: center;
        width: 100%;
        padding: 0.2em 0;
      }
      .mmp-shortcuts__button > div > span {
        ${ellipsis}
        line-height: calc(var(--mmp-unit) * 0.6);
        text-transform: initial;
      }
      .mmp-shortcuts__button > div > ha-icon {
        width: calc(var(--mmp-unit) * 0.6);
        height: calc(var(--mmp-unit) * 0.6);
      }
      .mmp-shortcuts__button > div > img {
        height: 24px;
      }
    `,
  ];
}
