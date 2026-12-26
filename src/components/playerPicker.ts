import { LitElement, css, html, nothing, PropertyValues, TemplateResult } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';

import { HomeAssistant } from '../types';
import { buttonStyles, ellipsis } from '../styles';
import { loadMediaPlayerElement } from '../utils/mediaPlayer';

interface GenericPicker extends LitElement {
  open(ev: Event): Promise<void>;
  refreshItems(): void;
}

interface PickerItem {
  id: string;
  primary: string;
  icon?: string;
}

@customElement('mmp-player-picker')
export class MiniMediaPlayerPicker extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public items!: PickerItem[];
  @property({ attribute: false }) public value?: string;
  @property() public label!: string;
  @property() public icon?: string;
  @property({ type: Boolean, reflect: true }) public full = false;

  @query('ha-generic-picker') private picker!: GenericPicker;

  private getItems = () => this.items;

  protected updated(changed: PropertyValues): void {
    if (changed.has('items')) this.picker.refreshItems?.();
  }

  render(): TemplateResult {
    const selected = this.items.find((item) => item.id === this.value);
    const icon = this.icon || selected?.icon;
    const text = selected?.primary || this.value || this.label;
    const iconOnly = this.icon && !this.full;
    const buttonLabel = this.value ? `${this.label}: ${text}` : this.label;

    return html`
      <ha-generic-picker
        .hass=${this.hass}
        .label=${this.label}
        .value=${this.value}
        .getItems=${this.getItems}
        no-sort
        @click=${(ev: Event) => ev.stopPropagation()}
        @value-changed=${this.handleChange}
      >
        <ha-button
          slot="field"
          class=${iconOnly ? 'icon' : nothing}
          appearance=${this.icon ? 'plain' : 'filled'}
          variant="neutral"
          title=${buttonLabel}
          aria-label=${buttonLabel}
          @click=${this.openPicker}
        >
          ${icon ? html`<ha-icon slot=${iconOnly ? nothing : 'start'} .icon=${icon}></ha-icon>` : nothing}
          ${iconOnly ? nothing : text}
          ${!this.icon ? html`<ha-icon slot="end" icon="mdi:chevron-down"></ha-icon>` : nothing}
        </ha-button>
      </ha-generic-picker>
    `;
  }

  private async openPicker(ev: Event): Promise<void> {
    ev.stopPropagation();
    await loadMediaPlayerElement('ha-generic-picker');
    if (!this.isConnected) return;
    await this.picker.updateComplete;
    await this.picker.open(ev);
  }

  private handleChange(ev: CustomEvent<{ value?: string }>): void {
    ev.stopPropagation();
    const { value } = ev.detail;
    if (!value || value === this.value || !this.items.some((item) => item.id === value)) return;
    this.dispatchEvent(new CustomEvent('change', { detail: value }));
  }

  static styles = [
    buttonStyles,
    css`
      :host {
        display: block;
        flex: 0 0 auto;
      }
      :host([full]) {
        flex: 0 1 auto;
        min-width: 0;
      }
      ha-button {
        max-width: 100%;
      }
      ha-button::part(label) {
        ${ellipsis}
      }
      ha-button[appearance='filled'] {
        width: 100%;
      }
      ha-button[appearance='filled']::part(label) {
        flex: 1;
        text-align: start;
      }
    `,
  ];
}
