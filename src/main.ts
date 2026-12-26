import { LitElement, css, html, nothing, TemplateResult } from 'lit';
import { state, customElement } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { join } from 'lit/directives/join.js';
import { keyed } from 'lit/directives/keyed.js';
import { ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import type { DirectiveResult } from 'lit/directive.js';
import type { StyleMapDirective } from 'lit/directives/style-map.js';

import { generateConfig } from './config/config';
import Player from './model';
import { ellipsis, stack } from './styles';
import handleClick from './utils/handleClick';
import Artwork, { ARTWORK_FADE_MS } from './artwork';

import './components/groupList';
import './components/shortcuts';
import './components/tts';
import './components/progress';
import './components/powerstrip';
import './components/mediaControls';

import { HomeAssistant, MediaPlayerEntity } from './types';
import type { CardConfig, ResolvedConfig, Speaker } from './config/types';

const NAME_SOURCES = ['formatEntityName', 'entities', 'devices', 'areas', 'floors'] as const;

@customElement('mini-media-player')
export class MiniMediaPlayer extends LitElement {
  set hass(hass: HomeAssistant) {
    const previous = this._hass;
    this._hass = hass;
    const player = this.player;
    if (!this.config || !hass) return;
    if (!previous || previous.states[this.config.entity] !== hass.states[this.config.entity] ||
      (player && previous.states[player.groupId] !== hass.states[player.groupId]) ||
      (this.groupVisible && this.speakers.some(({ entity_id }) => previous.states[entity_id] !== hass.states[entity_id])) ||
      previous.language !== hass.language || previous.localize !== hass.localize ||
      NAME_SOURCES.some(key => previous[key] !== hass[key]) ||
      previous.formatEntityAttributeValue !== hass.formatEntityAttributeValue ||
      previous.formatEntityState !== hass.formatEntityState
    ) {
      this.requestUpdate();
    } else if (player && !this.isUpdatePending) {
      player.hass = hass;
    }
  }

  get hass(): HomeAssistant {
    return this._hass;
  }

  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly motionChanged = () => this.requestUpdate();
  private marqueeObserver?: ResizeObserver;
  private marqueeAnimations: Animation[] = [];
  private readonly artwork = new Artwork(this);
  @state() private groupVisible = false;
  @state() private config!: ResolvedConfig;
  private _hass!: HomeAssistant;
  private player?: Player;
  private registry?: HomeAssistant['entities'];
  private speakers: Speaker[] = [];
  private idleTimer?: number;

  public static async getConfigElement() {
    await import('./editor');
    return document.createElement('mini-media-player-editor');
  }

  public static getStubConfig(hass: HomeAssistant, entities: string[] = [], fallback: string[] = []) {
    const isPlayer = (id: string) => id.startsWith('media_player.') && Boolean(hass.states[id]);
    return { entity: entities.find(isPlayer) || fallback.find(isPlayer) || Object.keys(hass.states).find(isPlayer) || '' };
  }

  setConfig(config: CardConfig) {
    const previous = this.config;
    this.config = generateConfig(config);
    const changed = previous?.entity !== config.entity;
    if (changed) this.artwork.clear();
    const { enabled, display } = this.config.speaker_group;
    if (!enabled || changed || previous?.speaker_group.display !== display) {
      this.groupVisible = enabled && (display === 'expanded' || display === 'always');
    }
  }

  protected willUpdate() {
    if (!this.config || !this.hass || !this.isConnected) return;
    const entity = this.hass.states[this.config.entity] as MediaPlayerEntity | undefined;
    const changed = this.player?.config !== this.config;
    if (!entity) {
      this.player = undefined;
    } else if (!this.player || changed || this.player.hass !== this.hass ||
      (!this.player.idle && this.player.idleAt <= Date.now())) {
      // A new reference also updates child components on language and speaker changes.
      this.player = new Player(this.hass, this.config, entity);
    }
    if (changed || this.registry !== this.hass.entities) {
      this.registry = this.hass.entities;
      this.speakers = this.player?.speakerCandidates ?? [];
    }
    this.artwork.update(this.player);
  }

  protected updated() {
    if (!this.isConnected) return;
    clearTimeout(this.idleTimer);
    const player = this.player;
    if (!player) return;
    if (player.isActive && Number.isFinite(player.idleAt)) {
      const delay = Math.min(2_147_483_647, player.idleAt - Date.now());
      this.idleTimer = window.setTimeout(() => this.requestUpdate(), delay);
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.reducedMotion.addEventListener('change', this.motionChanged);
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.reducedMotion.removeEventListener('change', this.motionChanged);
    clearTimeout(this.idleTimer);
  }

  render(): TemplateResult | undefined {
    const { config, player, hass } = this;
    if (!config || !hass) return;
    if (!player) {
      return html`
        <hui-warning .hass=${hass}>
          ${hass.localize('ui.card.common.entity_not_found') || 'Entity not found'} ${config.entity}
        </hui-warning>
      `;
    }

    return html`
      <ha-card
        class=${this.computeClasses(player)}
        style=${this.computeStyles()}
        artwork=${config.artwork}
        content=${this.artwork.current?.content || 'none'}
        @click=${this.handlePopup}
      >
        ${this.renderBackground()}
        <div class="mmp-player">
          <div class="mmp-player__core" ?inactive=${player.idle}>
            ${this.renderIcon(player)}
            <div class="entity__info">
              ${this.renderEntityName(player)}
              ${this.renderMediaInfo(player)}
            </div>
            <mmp-powerstrip
              .player=${player}
              .groupVisible=${this.groupVisible}
              ?flow=${config.flow}
              @toggleGroupList=${this.toggleGroupList}
            ></mmp-powerstrip>
          </div>
          <div class="mmp-player__adds">
            ${!config.collapse && player.isActive
              ? html`<mmp-media-controls .player=${player}></mmp-media-controls>` : nothing}
            ${this.renderShortcuts(player)}
            ${config.tts ? html`<mmp-tts .player=${player}></mmp-tts>` : nothing}
            ${this.groupVisible && player.canGroup
              ? html`<mmp-group-list .entities=${this.speakers} .player=${player}></mmp-group-list>` : nothing}
            ${player.showProgress ? html`<mmp-progress .player=${player}></mmp-progress>` : nothing}
          </div>
        </div>
      </ha-card>
    `;
  }

  private renderShortcuts(player: Player) {
    const { buttons, list, hide_when_off } = player.config.shortcuts;
    if (!buttons?.length && !list?.length) return nothing;
    if (hide_when_off && player.entity.state === 'off') return nothing;
    return html`<mmp-shortcuts .player=${player}></mmp-shortcuts>`;
  }

  computeClasses(player: Player) {
    const { config } = this;
    return classMap({
      '--embedded': config.embedded,
      '--more-info': config.tap_action.action !== 'none',
      '--has-artwork': config.artwork !== 'thumbnail' && Boolean(this.artwork.current),
      '--transitioning': this.artwork.transitioning,
      '--flow': config.flow,
      '--progress': player.showProgress,
    });
  }

  renderBackground() {
    const { artwork } = this.config;
    return html`
      <div class="mmp__bg">
        ${artwork === 'thumbnail' || artwork === 'off' ? nothing : html`
          <div class="covers">
            ${repeat(this.artwork.layers, cover => cover, ({ image, background }) => html`
              <div class="cover" style=${styleMap({ '--mmp-artwork-color': background || undefined })}>${image}</div>
            `)}
          </div>
        `}
      </div>
    `;
  }

  handlePopup(e: MouseEvent) {
    e.stopPropagation();
    handleClick(this, this._hass, this.config.tap_action, this.config.entity);
  }

  renderIcon(player: Player): TemplateResult | undefined {
    if (!this.config.show_icon) return;
    if (this.artwork.current && this.config.artwork === 'thumbnail') {
      return html`<div class="entity__artwork">${this.artwork.current.image}</div>`;
    }

    const active = this.config.state_color && player.isActive;
    return html`
      <div class="entity__icon" ?color=${active}>
        <ha-state-icon .icon=${this.config.icon} .stateObj=${player.entity}></ha-state-icon>
      </div>
    `;
  }

  renderEntityName(player: Player): TemplateResult | undefined {
    if (!this.config.show_name) return;

    const { name } = this.config;
    const label = typeof name === 'string' && name
      ? name : this.hass.formatEntityName?.(player.entity, name || undefined) ?? player.attributes.friendly_name ?? '';
    const { enabled, show_count } = this.config.speaker_group;
    const count = enabled && show_count ? player.group.length : 0;
    return html`<div class="entity__info__name">${label}${count > 1 ? ` +${count - 1}` : ''}</div>`;
  }

  renderMediaInfo(player: Player): TemplateResult | DirectiveResult | undefined {
    if (this.config.info === 'off') return;
    const items = player.getMediaInfo();
    if (!items.length) return;
    const separator = ' · ';
    const fields = items.map(({ attr, text }) => {
      const value = attr === 'last_changed' || attr === 'last_updated'
        ? html`<ha-relative-time .datetime=${text} capitalize></ha-relative-time>`
        : text;
      return html`<span class=${`attr__${attr}`}>${value}</span>`;
    });
    const content = join(fields, separator);

    const scroll = this.config.info === 'scroll';
    if (scroll && !this.reducedMotion.matches && player.isActive) {
      return keyed(
        items.map((i) => i.text).join(separator),
        html`<div class="entity__info__media" short ${ref(this.observeMarquee)}>
          <div class="marquee">${content}</div>
        </div>`,
      );
    }

    const short = scroll || this.config.info === 'short' || this.config.collapse || !player.isActive;
    return html`<div class="entity__info__media" ?short=${short}>${content}</div>`;
  }

  computeStyles(): DirectiveResult<typeof StyleMapDirective> {
    const foreground = this.artwork.current?.foreground;
    if (!foreground) return styleMap({});
    return styleMap({
      '--mmp-text-color': foreground,
      '--mmp-accent-color': foreground,
      '--secondary-text-color': foreground,
      '--mmp-media-cover-info-color': foreground,
      '--ha-control-color': foreground,
    });
  }

  private stopMarquee(): void {
    this.marqueeAnimations.forEach((animation) => animation.cancel());
    this.marqueeAnimations = [];
  }

  private observeMarquee(viewport?: Element): void {
    this.marqueeObserver?.disconnect();
    this.marqueeObserver = undefined;
    this.stopMarquee();
    const text = viewport?.firstElementChild;
    if (!viewport || !text) return;

    this.marqueeObserver = new ResizeObserver(() => {
      this.stopMarquee();
      const distance = text.clientWidth - viewport.clientWidth;
      const scrolling = distance > 0 && viewport.clientWidth > 0;
      viewport.toggleAttribute('scroll', scrolling);
      if (!scrolling) return;

      const travel = Math.max(800, (distance / 32) * 1000);
      const pause = 1800;
      const duration = travel + pause;
      // Alternating iterations share the pause at each end.
      const hold = pause / 2 / duration;
      const rtl = getComputedStyle(viewport).direction === 'rtl';
      const start = { transform: 'translateX(0)' };
      const end = { transform: `translateX(${rtl ? distance : -distance}px)` };
      const timing: KeyframeAnimationOptions = {
        duration,
        delay: pause / 2,
        direction: 'alternate',
        iterations: Infinity,
        fill: 'both',
      };

      // Move the fade outside the viewport while the corresponding edge is fully visible.
      const fade = 250 / duration;
      const expanded = 'calc(100% + var(--marquee-fade)) 100%';
      const first = { maskSize: expanded, maskPosition: rtl ? 'left' : 'right' };
      const last = { maskSize: expanded, maskPosition: rtl ? 'right' : 'left' };
      this.marqueeAnimations = [
        text.animate([start, { ...start, offset: hold }, { ...end, offset: 1 - hold }, end], timing),
        viewport.animate(
          [
            first,
            { ...first, offset: hold },
            { maskSize: '100% 100%', maskPosition: first.maskPosition, offset: hold + fade },
            { maskSize: '100% 100%', maskPosition: last.maskPosition, offset: 1 - hold - fade },
            { ...last, offset: 1 - hold },
            last,
          ],
          timing,
        ),
      ];
    });
    this.marqueeObserver.observe(viewport);
    this.marqueeObserver.observe(text);
  }

  toggleGroupList(): void {
    this.groupVisible = !this.groupVisible;
  }

  public getCardSize(): number {
    return this.config.collapse ? 1 : 2;
  }

  static styles = css`
    :host {
      overflow: visible !important;
      display: block;
      --mmp-gap: var(--ha-space-3, 12px);
      --mmp-scale: var(--mini-media-player-scale, 1);
      --mmp-unit: calc(var(--mmp-scale) * 40px);
      --mmp-button-size: var(--mini-media-player-button-size, calc(var(--mmp-scale) * 48px));
      --mmp-control-height: var(--control-select-thickness, var(--feature-height, 42px));
      --mmp-control-radius: var(--control-switch-border-radius, var(--ha-border-radius-lg, 12px));
      --mmp-padding: var(--ha-space-3, 12px);
      --mmp-core-inset: calc(10px - var(--mmp-padding));
      --mmp-content-padding: calc(var(--mmp-padding) - var(--ha-card-border-width, 1px));
      --mmp-name-font-weight: var(
        --mini-media-player-name-font-weight,
        var(--ha-tile-info-primary-font-weight, var(--ha-font-weight-medium, 500))
      );
      --mmp-accent-color: var(--mini-media-player-accent-color, var(--accent-color, #f39c12));
      --mmp-overlay-color: var(--mini-media-player-overlay-color, rgba(0, 0, 0, 0.5));
      --mmp-overlay-color-stop: var(--mini-media-player-overlay-color-stop, 25%);
      --mmp-overlay-base-color: var(--mini-media-player-overlay-base-color, #fff);
      --mmp-text-color: var(--mini-media-player-base-color, var(--primary-text-color, #000));
      --mmp-active-color: var(--mmp-accent-color);
      --mmp-button-color: var(
        --mini-media-player-button-color,
        color-mix(
          in srgb,
          var(--control-select-background, var(--disabled-color, #bdbdbd))
            calc(var(--control-select-background-opacity, 0.2) * 100%),
          transparent
        )
      );
      --mmp-icon-color: var(
        --mini-media-player-icon-color,
        var(--mini-media-player-base-color, var(--state-icon-color, #44739e))
      );
      --mmp-icon-active-color: var(--mmp-active-color);
      --mmp-bg-opacity: var(--mini-media-player-background-opacity, 1);
      --mmp-artwork-opacity: var(--mini-media-player-artwork-opacity, 1);
      --mmp-progress-height: var(--mini-media-player-progress-height, 6px);
      --mmp-border-radius: var(--ha-card-border-radius, 12px);
      color: var(--mmp-text-color);
    }
    ha-card.--has-artwork {
      --mmp-accent-color: var(
        --mini-media-player-overlay-accent-color,
        var(--mini-media-player-accent-color, var(--accent-color, #f39c12))
      );
      --mmp-text-color: var(--mmp-overlay-base-color);
      --mmp-button-backdrop: blur(4px);
      --mmp-active-color: rgba(255, 255, 255, 0.5);
      --mmp-button-color: var(--mini-media-player-button-color, rgba(255, 255, 255, 0.32));
      --mmp-icon-color: var(--mmp-text-color);
      --mmp-icon-active-color: var(--mmp-text-color);
      --disabled-color: var(--mini-media-player-overlay-color, rgba(255, 255, 255, 0.75)) !important;
      --ha-switch-checked-background-color: var(--mmp-accent-color);
      --ha-switch-background-color: color-mix(in srgb, var(--mmp-text-color) 45%, transparent);
      --ha-color-form-background: var(--mmp-button-color);
      --ha-color-form-background-hover: color-mix(in srgb, var(--mmp-button-color), var(--mmp-text-color) 8%);
      --mmp-placeholder-color: var(--mmp-text-color);
      --wa-form-control-value-color: var(--mmp-text-color);
      --ha-slider-indicator-color: var(--mmp-accent-color);
      --ha-slider-thumb-color: var(--mmp-accent-color);
    }
    ha-card {
      cursor: default;
      display: flex;
      background: transparent;
      overflow: visible;
      padding: 0;
      position: relative;
      color: var(--mmp-text-color);
      transition: color var(--mmp-fade, 0s);
      font-size: calc(var(--mmp-unit) * 0.35);
      --ha-icon-button-size: var(--mmp-unit);
      --mdc-icon-size: calc(var(--mmp-unit) * 0.6);
    }
    ha-card.--embedded {
      box-shadow: none;
      border: none;
      --mmp-core-inset: 0px;
      --mmp-progress-height: var(--mini-media-player-progress-height, 4px);
      --mmp-border-radius: 0px;
      --mmp-content-padding: 0px;
    }
    ha-card.--more-info {
      cursor: pointer;
    }
    .mmp__bg,
    .mmp-player {
      border-radius: var(--mmp-border-radius);
    }
    ha-card.--transitioning {
      --mmp-fade: ${ARTWORK_FADE_MS}ms ease-in-out;
    }
    @media (prefers-reduced-motion: reduce) {
      ha-card {
        --mmp-fade: 0s !important;
      }
    }
    ha-card::before {
      content: '';
      padding-top: 0;
      transition: padding-top var(--mmp-fade, 0s);
    }
    ha-card[artwork='full_cover'].--has-artwork::before {
      padding-top: 56%;
    }
    ha-card[artwork='full_cover'].--has-artwork[content='music']::before,
    ha-card[artwork='full_cover_fit'].--has-artwork::before {
      padding-top: 100%;
    }
    .mmp__bg, .covers, .cover, .cover::after, .mmp-player::before {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .mmp__bg {
      background: var(--ha-card-background, var(--card-background-color, white));
      overflow: hidden;
      opacity: var(--mmp-bg-opacity);
    }
    ha-card.--embedded .mmp__bg {
      background-color: transparent;
    }
    .mmp__bg, .covers, .mmp-player::before {
      transition: opacity var(--mmp-fade, 0s);
    }
    .covers, .mmp-player::before {
      opacity: 0;
    }
    .--has-artwork .mmp__bg {
      opacity: var(--mmp-artwork-opacity);
    }
    .--has-artwork .covers, .--has-artwork .mmp-player::before {
      opacity: 1;
    }
    .cover {
      background: var(--mmp-artwork-color, #212121);
    }
    .cover + .cover, .entity__artwork, [artwork='thumbnail'] .entity__icon {
      animation: fade-in var(--mmp-fade, 0s);
    }
    .cover img, .entity__artwork img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    [artwork='full_cover_fit'] .cover img {
      object-fit: contain;
    }
    [artwork='material'] .cover img, [artwork='material'] .cover::after {
      position: absolute;
      inset: 0 0 0 auto;
      height: 100%;
      width: auto;
      aspect-ratio: 1;
    }
    [artwork='material'] .cover::after {
      content: '';
      background: linear-gradient(to left, transparent, var(--mmp-artwork-color, #212121));
    }
    [artwork='cover'] .cover::after {
      content: '';
      background: var(--mmp-overlay-color);
    }
    [artwork*='full_cover'] .mmp-player::before {
      content: '';
      z-index: -1;
      border-radius: inherit;
      background: linear-gradient(to top, var(--mmp-overlay-color) var(--mmp-overlay-color-stop), transparent);
    }
    .mmp-player {
      align-self: flex-end;
      box-sizing: border-box;
      min-width: 0;
      position: relative;
      padding: var(--mmp-content-padding);
      z-index: 0;
      width: 100%;
    }
    ha-card.--embedded .mmp-player {
      padding-block: 2px;
    }
    .mmp-player__core {
      display: flex;
      position: relative;
      align-items: center;
      margin-inline: var(--mmp-core-inset) 0;
    }
    .entity__info {
      justify-content: center;
      display: flex;
      flex: 1 1 6em;
      flex-direction: column;
      gap: var(--ha-tile-info-gap, 0);
      min-width: 0;
      font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif);
      position: relative;
      overflow: hidden;
      user-select: none;
    }
    .entity__icon {
      color: var(--mmp-icon-color);
      transition: color var(--mmp-fade, 0s);
    }
    .entity__icon[color] {
      color: var(--mmp-icon-active-color);
    }
    .entity__artwork {
      overflow: hidden;
    }
    .entity__artwork,
    .entity__icon {
      border-radius: 100%;
      height: calc(var(--mmp-unit) * 0.9);
      width: calc(var(--mmp-unit) * 0.9);
      min-width: calc(var(--mmp-unit) * 0.9);
      line-height: calc(var(--mmp-unit) * 0.9);
      margin-inline-end: calc(var(--mmp-unit) / 4);
      position: relative;
      text-align: center;
    }
    .entity__info__name,
    .entity__info__media[short] {
      ${ellipsis}
    }
    .entity__info__name {
      font-size: calc(var(--ha-tile-info-primary-font-size, var(--ha-font-size-m, 14px)) * var(--mmp-scale));
      line-height: var(--ha-tile-info-primary-line-height, var(--ha-line-height-normal, 1.6));
      letter-spacing: var(--ha-tile-info-primary-letter-spacing, 0.1px);
      font-weight: var(--mmp-name-font-weight);
    }
    .entity__info__media {
      font-size: calc(var(--ha-tile-info-secondary-font-size, var(--ha-font-size-s, 12px)) * var(--mmp-scale));
      font-weight: var(--ha-tile-info-secondary-font-weight, var(--ha-font-weight-normal, 400));
      line-height: var(--ha-tile-info-secondary-line-height, var(--ha-line-height-condensed, 1.2));
      letter-spacing: var(--ha-tile-info-secondary-letter-spacing, 0.4px);
      color: var(--ha-tile-info-secondary-color, var(--mmp-text-color));
      max-height: 6em;
      word-break: break-word;
      transition: color var(--mmp-fade, 0s);
      -webkit-text-size-adjust: 100%;
    }
    .entity__info__media[short] {
      max-height: 1lh;
    }
    .mmp-player__core[inactive] .entity__info__media {
      max-width: 200px;
    }
    .marquee {
      width: max-content;
    }
    .entity__info__media[scroll] {
      --marquee-fade: 10px;
      mask-image: linear-gradient(
        to right,
        transparent,
        black var(--marquee-fade),
        black calc(100% - var(--marquee-fade)),
        transparent
      );
      mask-repeat: no-repeat;
    }
    ha-card.--has-artwork .entity__info__media {
      color: var(--mmp-media-cover-info-color, var(--mini-media-player-media-cover-info-color, var(--mmp-text-color)));
    }
    .mmp-player__adds {
      ${stack}
    }
    .mmp-player__adds > :first-child:not(mmp-media-controls) {
      margin-block-start: var(--mmp-gap);
    }
    mmp-powerstrip {
      flex: 0 1 auto;
      justify-content: flex-end;
      align-items: center;
      max-width: 100%;
    }
    ha-card.--flow mmp-powerstrip {
      flex: 1;
      justify-content: space-between;
    }
    ha-card.--flow .entity__info {
      display: none;
    }
    ha-card.--progress .mmp-player {
      padding-block-end: 0;
      overflow: clip;
    }
    mmp-progress {
      margin-inline: calc(-1 * var(--mmp-content-padding));
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
  `;
}

// Configures the preview in the Lovelace card picker
window.customCards ??= [];
window.customCards.push({
  type: 'mini-media-player',
  name: 'Mini Media Player',
  preview: false,
  description: 'A minimalistic yet customizable media player card',
  getEntitySuggestion: (hass: HomeAssistant, entityId: string) => {
    if (!hass.states[entityId]) return null;
    if (entityId.split('.')[0] !== 'media_player') return null;
    return {
      config: {
        type: 'custom:mini-media-player',
        entity: entityId,
      },
    };
  },
});
