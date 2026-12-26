import { html } from 'lit';

export function iconButton(icon: string, label: string, click: (ev: MouseEvent) => void,
  { active = false, inactive = false, className = '' } = {}) {
  return html`
    <ha-button class="icon ${className}" appearance="plain" variant="neutral"
      title=${label} aria-label=${label} ?color=${active} ?inactive=${inactive && !active} @click=${click}>
      <ha-icon .icon=${icon}></ha-icon>
    </ha-button>
  `;
}
