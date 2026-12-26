import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';

import { buttonStyles } from '../styles';
import t from '../translations';
import { MediaPlayerFeature } from '../types';
import type Player from '../model';
import type { Speaker } from '../config/types';

@customElement('mmp-group-list')
export class MiniMediaPlayerGroupList extends LitElement {
  @property({ attribute: false }) public entities!: Speaker[];
  @property({ attribute: false }) public player!: Player;

  render() {
    const { hass, groupId, group, master, isGrouped } = this.player;
    const canEdit = !master || master === groupId;
    const manual = this.player.config.speaker_group.entities.length > 0;
    const speakers = this.entities.map(({ entity_id, name }) => ({
      id: entity_id,
      name: name || hass.states[entity_id]?.attributes.friendly_name || entity_id,
      supported: this.player.supportsFeature(MediaPlayerFeature.GROUPING, entity_id),
      checked: entity_id === groupId || group.includes(entity_id),
    })).filter(speaker => manual || speaker.supported);
    const available = speakers.filter(item => item.supported && !item.checked).map(item => item.id);
    return html`
      <div class="mmp-group-list" @click=${(ev: Event) => ev.stopPropagation()}>
        <span class="mmp-group-list__title">${t(hass, 'title.speaker_management')}</span>
        ${speakers.map(({ id, name, checked, supported }) => html`
          <ha-switch
            .checked=${live(checked)}
            .disabled=${id === groupId || !canEdit || !supported}
            @change=${(ev: Event) => {
              const control = ev.currentTarget as HTMLElement & { checked: boolean };
              if (control.checked) this.player.join(ev, [id]);
              else this.player.unjoin(ev, id);
            }}
          >
            ${name} ${id === master ? html`<span class="master">(${t(hass, 'label.master')})</span>` : nothing}
          </ha-switch>
        `)}
        <div class="mmp-group-list__buttons">
          <ha-button
            appearance="filled"
            variant="neutral"
            ?disabled=${!isGrouped}
            @click=${(ev: Event) => this.player.unjoin(ev, groupId)}
          >
            ${hass.localize('ui.common.leave')}
          </ha-button>
          ${isGrouped && canEdit ? html`
            <ha-button
              appearance="filled"
              variant="neutral"
              @click=${(ev: Event) => this.player.unjoin(ev, group)}
            >
              ${t(hass, 'label.ungroup')}
            </ha-button>
          ` : nothing}
          <ha-button
            appearance="filled"
            variant="neutral"
            ?disabled=${!canEdit || !available.length}
            @click=${(ev: Event) => this.player.join(ev, available)}
          >
            ${t(hass, 'label.group_all')}
          </ha-button>
        </div>
      </div>
    `;
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
      }
      .mmp-group-list {
        display: flex;
        flex-direction: column;
        margin-inline-start: var(--mmp-gap);
      }
      .mmp-group-list__title {
        font-weight: 500;
        letter-spacing: 0.1em;
        margin-block-end: var(--mmp-gap);
        text-transform: uppercase;
      }
      .mmp-group-list__buttons {
        display: flex;
        flex-wrap: wrap;
        gap: var(--mmp-gap);
        margin-block-start: var(--mmp-gap);
        margin-inline-end: var(--mmp-gap);
      }
      ha-switch {
        padding-block: 0.6em;
      }
      ha-switch::part(label) {
        color: var(--mmp-text-color);
        transition: color var(--mmp-fade, 0s);
      }
      ha-switch::part(control) {
        transition: background-color var(--mmp-fade, 0.15s);
      }
      .master {
        font-weight: 500;
      }
      ha-button {
        flex: 1 1 120px;
      }
      ha-button::part(label) {
        overflow-wrap: anywhere;
      }
    `,
  ];
}
