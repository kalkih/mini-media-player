import { css } from 'lit';

export const stack = css`
  display: flex;
  flex-direction: column;
  gap: var(--mmp-gap);
`;

export const ellipsis = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const buttonStyles = css`
  ha-button::part(base) {
    position: relative;
  }
  @media (hover: hover) {
    ha-button::part(base)::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      background: currentColor;
      opacity: 0;
      transition: opacity 80ms ease-in-out;
    }
    ha-button:hover:not([disabled]):not(:active)::part(base)::before {
      opacity: var(--mmp-hover-opacity, 0.1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ha-button::part(base)::before {
      transition: none;
    }
  }
  ha-button[appearance='filled'] {
    --mmp-hover-opacity: 0.08;
    --ha-button-height: var(--mmp-control-height);
    --ha-button-border-radius: var(--mmp-control-radius);
    --ha-button-box-shadow: none;
    --wa-form-control-padding-inline: var(--mmp-gap);
    --wa-color-on-normal: var(--mmp-text-color);
    --wa-color-fill-normal: var(--mmp-button-color);
    --button-color-fill-normal-hover: var(--wa-color-fill-normal);
    --button-color-fill-normal-active: color-mix(in srgb, var(--wa-color-fill-normal), var(--mmp-text-color) 12%);
    min-width: 0;
  }
  ha-button[appearance='filled']::part(base) {
    backdrop-filter: var(--mmp-button-backdrop, none);
    transition: background-color var(--mmp-fade, 0s), color var(--mmp-fade, 0s),
      backdrop-filter var(--mmp-fade, 0s);
    font-size: inherit;
  }
  ha-button[appearance='plain'] {
    --ha-button-height: var(--ha-icon-button-size);
    --ha-button-border-radius: var(--ha-icon-button-size);
    --wa-color-on-normal: currentColor;
    --wa-color-fill-quiet: transparent;
    color: var(--mmp-text-color, var(--primary-text-color));
    transition: color var(--mmp-fade, 0.25s);
  }
  ha-button.icon {
    --wa-form-control-padding-inline: 0;
    --ha-button-label-overflow: visible;
    flex-shrink: 0;
  }
  ha-button.icon::part(base) {
    width: var(--ha-icon-button-size);
    outline-offset: -4px;
  }
  ha-button[color] {
    color: var(--mmp-accent-color, var(--accent-color));
  }
  ha-button[inactive] {
    opacity: 0.5;
  }
  ha-button.icon::part(label),
  ha-button.icon ha-icon {
    display: flex;
  }
`;
