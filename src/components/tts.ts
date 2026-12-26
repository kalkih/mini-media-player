import { customElement, property } from 'lit/decorators.js';
import type Player from '../model';
import { LitElement, css, html } from 'lit';

import { buttonStyles } from '../styles';
import t from '../translations';

@customElement('mmp-tts')
export class MiniMediaPlayerTts extends LitElement {
  @property({ attribute: false }) player!: Player;

  get config() {
    return this.player.config.tts!;
  }

  get label() {
    return this.player.hass.localize('ui.card.media_player.text_to_speak') || 'Text to speak';
  }

  get configured() {
    if ('action' in this.config) return !('entity' in this.config) && /^\w+\.\w+$/.test(this.config.action);
    const { entity } = this.config;
    const providers = Array.isArray(entity) ? entity : [entity];
    return providers.length && providers.every(id => /^tts\.\w+$/.test(id));
  }

  render() {
    if (!this.configured) {
      return html`<span>${t(this.player.hass, 'label.tts_config')}</span>`;
    }

    return html`
      <ha-input
        aria-label=${this.label}
        placeholder="${this.label}..."
        @click=${(e: Event) => e.stopPropagation()}
      ></ha-input>
      <ha-button appearance="filled" variant="neutral" @click=${this.handleTts}>
        ${t(this.player.hass, 'label.send')}
      </ha-button>
    `;
  }

  async handleTts(e: MouseEvent) {
    e.stopPropagation();
    const input = this.renderRoot.querySelector<HTMLInputElement>('ha-input')!;
    const message = input.value.trim();
    if (!message) return;
    const button = e.currentTarget as HTMLButtonElement;
    button.disabled = true;
    try {
      await this.send(message);
      if (input.value.trim() === message) input.value = '';
    } catch {
      // Home Assistant reports service errors. Keep the text for another attempt.
    } finally {
      button.disabled = false;
    }
  }

  send(message: string) {
    if ('action' in this.config) {
      const { action, data, message_field = 'message' } = this.config;
      const [domain, service] = action.split('.');
      const payload = { ...data, [message_field]: message };
      if (!('entity_id' in payload || 'target' in payload || 'media_player_entity_id' in payload)) {
        payload.entity_id = this.player.id;
      }
      return this.player.hass.callService(domain, service, payload);
    }

    const { entity, media_player_entity_id = this.player.id, ...options } = this.config;
    return this.player.hass.callService('tts', 'speak', { ...options, media_player_entity_id, message }, { entity_id: entity });
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        --mmp-control-height: 48px;
        display: flex;
        gap: var(--mmp-gap);
      }
      ha-input {
        --ha-input-padding-bottom: 0;
        cursor: text;
        flex: 1;
        min-width: 0;
      }
      ha-input::part(wa-base) {
        height: var(--mmp-control-height);
        border-radius: var(--mmp-control-radius);
        transition: background-color var(--mmp-fade, 0.15s);
      }
      ha-input::part(wa-input), ha-input::part(wa-input)::placeholder {
        transition: color var(--mmp-fade, 0s);
      }
      ha-input::part(wa-base)::after {
        content: none;
      }
      ha-input:focus-within::part(wa-base) {
        outline: var(--wa-focus-ring, 2px solid var(--primary-color));
      }
      ha-input::part(wa-input)::placeholder {
        color: var(--mmp-placeholder-color, var(--ha-color-neutral-60));
      }
    `,
  ];
}
