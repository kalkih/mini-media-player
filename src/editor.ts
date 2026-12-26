import type { HomeAssistant } from './types';
import type { CardConfig } from './config/types';
import { customElement, property, state } from 'lit/decorators.js';
import { LitElement, html, nothing, PropertyValues } from 'lit';
import { createEditorForm, updateConfig } from './config/editor';

const computeLabel = (field: { label: string }) => field.label;
const computeHelper = (field: { helper?: string }) => field.helper;

@customElement('mini-media-player-editor')
export default class MiniMediaPlayerEditor extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @state() private _config!: CardConfig;
  private _form?: ReturnType<typeof createEditorForm>;

  connectedCallback() {
    super.connectedCallback();
    // Lovelace loads the form controls on demand.
    if (!customElements.get('ha-form')) {
      const tile = customElements.get('hui-tile-card') as { getConfigElement?(): Promise<HTMLElement> } | undefined;
      tile?.getConfigElement?.();
    }
  }

  setConfig(config: CardConfig) {
    this._config = config;
  }

  willUpdate(changed: PropertyValues) {
    if (!this.hass || !this._config) return;
    const previous = changed.get('hass') as HomeAssistant | undefined;
    if (!this._form || changed.has('_config') || previous?.localize !== this.hass.localize
      || previous?.language !== this.hass.language) {
      this._form = createEditorForm(this.hass, this._config);
    }
  }

  render() {
    if (!this.hass || !this._form) return nothing;
    return html`
      <ha-form
        .hass=${this.hass}
        .schema=${this._form.schema}
        .data=${this._form.data}
        .computeLabel=${computeLabel}
        .computeHelper=${computeHelper}
        @value-changed=${this.valueChanged}
      ></ha-form>
    `;
  }

  valueChanged(ev: CustomEvent<{ value: Record<string, unknown> }>) {
    if (!this._form) return;
    ev.stopPropagation();
    const config = updateConfig(this._config, this._form, ev.detail.value);
    if (config === this._config) return;
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
  }
}
