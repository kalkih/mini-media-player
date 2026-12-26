import { ResolvedConfig, Speaker } from './config/types';
import { HomeAssistant, MediaPlayerEntity, MediaPlayerEntityAttributes, MediaPlayerFeature as Feature } from './types';

const MEDIA_INFO = [
  { attr: 'media_title' },
  { attr: 'media_artist' },
  { attr: 'media_series_title' },
  { attr: 'media_season', prefix: 'S' },
  { attr: 'media_episode', prefix: 'E' },
  { attr: 'media_channel' },
  { attr: 'app_name' },
];

export default class Player {
  readonly idle: boolean;
  readonly idleAt: number;
  readonly id: string;
  readonly attributes: Readonly<MediaPlayerEntityAttributes>;
  private readonly updatedAt: number;

  constructor(
    public hass: HomeAssistant,
    readonly config: ResolvedConfig,
    readonly entity: MediaPlayerEntity,
  ) {
    this.id = entity.entity_id;
    this.attributes = entity.attributes;
    this.updatedAt = new Date(entity.attributes.media_position_updated_at ?? NaN).getTime();
    const idle = entity.state !== 'off' && entity.state !== 'unavailable' ? config.idle_view : undefined;
    this.idleAt = idle?.after && !this.isPlaying && Number.isFinite(this.updatedAt)
      ? this.updatedAt + idle.after * 60_000 : Infinity;
    this.idle = Boolean(idle?.states?.some(state => state === entity.state) || this.idleAt <= Date.now());
  }

  get isPlaying(): boolean {
    return this.entity.state === 'playing';
  }

  get isActive(): boolean {
    const { state } = this.entity;
    return state !== 'off' && state !== 'unavailable' && !this.idle;
  }

  get groupId(): string {
    return this.config.speaker_group.entity || this.id;
  }

  get group(): string[] {
    const entity = this.hass.states[this.groupId] as MediaPlayerEntity | undefined;
    return entity?.attributes.group_members ?? [];
  }

  get isGrouped(): boolean {
    return this.group.length > 1;
  }

  get canGroup(): boolean {
    return this.config.speaker_group.enabled && this.supportsFeature(Feature.GROUPING, this.groupId);
  }

  get speakerCandidates(): Speaker[] {
    const { enabled, entities, display } = this.config.speaker_group;
    if (!enabled || display === 'hidden' || entities.length) return entities;
    const registry = this.hass.entities;
    const platform = registry?.[this.groupId]?.platform;
    if (!registry || !platform) return [];
    const others = Object.keys(registry).filter(id =>
      id !== this.groupId && id.startsWith('media_player.') && registry[id].platform === platform);
    return [this.groupId, ...others].map(entity_id => ({ entity_id }));
  }

  supportsFeature(feature: Feature, id = this.id): boolean {
    const entity = this.hass.states[id];
    return Boolean(entity && entity.state !== 'unavailable' && ((entity.attributes.supported_features ?? 0) & feature));
  }

  get master(): string | undefined {
    return this.config.speaker_group.supports_master ? this.group[0] : undefined;
  }

  get picture(): string | undefined {
    if (!this.isActive || this.config.artwork === 'off') return;
    const local = this.attributes.entity_picture_local;
    return local ? this.hass.hassUrl(local) : this.attributes.entity_picture;
  }

  getMediaInfo(): { attr: string; text: string }[] {
    const content = this.config.state_content;
    if (content?.length) {
      const fields = Array.isArray(content) ? content : [content];
      return fields.map((attr) => ({ attr, text: this.formatField(attr) })).filter(({ text }) => text.trim());
    }

    const items: { attr: string; text: string }[] = [];
    for (const { attr, prefix = '' } of MEDIA_INFO) {
      if (attr === 'app_name' && items.length) continue;
      if (this.attributes.media_content_type === 'movie' && (attr === 'media_season' || attr === 'media_episode')) continue;
      const value = this.attributes[attr];
      if (value != null && String(value).trim()) items.push({ attr, text: prefix + String(value) });
    }
    return items;
  }

  private formatField(attr: string): string {
    const { hass } = this;
    if (attr === 'state') return hass.formatEntityState?.(this.entity) ?? this.entity.state;
    if (attr === 'last_changed' || attr === 'last_updated') return this.entity[attr] || '';
    if (!Object.hasOwn(this.attributes, attr)) return '';
    const value = this.attributes[attr];
    if (value == null || (typeof value === 'string' && !value.trim())) return '';
    return hass.formatEntityAttributeValue?.(this.entity, attr, value) ?? String(value);
  }

  get showProgress(): boolean {
    return this.config.progress !== 'off' && this.isActive;
  }

  get hasProgress(): boolean {
    return this.showProgress && Number.isFinite(this.updatedAt) &&
      Number.isFinite(this.attributes.media_position) && (this.attributes.media_duration ?? -1) >= 0;
  }

  get canSeek(): boolean {
    return this.hasProgress && (this.attributes.media_duration ?? 0) > 0 && this.supportsFeature(Feature.SEEK);
  }

  get progress(): number {
    const elapsed = this.isPlaying ? (Date.now() - this.updatedAt) / 1000 : 0;
    return (this.attributes.media_position ?? 0) + elapsed;
  }

  get powerAction() {
    const turnOn = this.entity.state === 'off' || this.entity.state === 'standby';
    if (this.config.power === 'off' || !this.supportsFeature(turnOn ? Feature.TURN_ON : Feature.TURN_OFF)) return;
    return this.config.power === 'toggle' ? 'toggle' : turnOn ? 'turn_on' : 'turn_off';
  }

  toggleMute(e: Event): void {
    for (const entity_id of this.volumeTargets) {
      if (this.supportsFeature(Feature.VOLUME_MUTE, entity_id)) {
        this.callService(e, 'volume_mute', { entity_id, is_volume_muted: !this.attributes.is_volume_muted });
      }
    }
  }

  toggleShuffle(e: Event): void {
    this.callService(e, 'shuffle_set', { shuffle: !this.attributes.shuffle });
  }

  toggleRepeat(e: Event): void {
    const next = { off: 'all', all: 'one', one: 'off' };
    this.callService(e, 'repeat_set', { repeat: next[this.attributes.repeat ?? 'off'] });
  }

  select(e: Event, attribute: 'source' | 'sound_mode', value: string): void {
    this.callService(e, `select_${attribute}`, { [attribute]: value });
  }

  changeVolume(e: Event, direction: 1 | -1): void {
    const step = this.config.volume_step;
    for (const id of this.volumeTargets) {
      const canSet = this.supportsFeature(Feature.VOLUME_SET, id);
      if (step && step > 0 && canSet && this.supportsFeature(Feature.VOLUME_SET)) {
        this.setTargetVolume(e, id, (this.attributes.volume_level ?? 0) + direction * step / 100);
      } else if (canSet || this.supportsFeature(Feature.VOLUME_STEP, id)) {
        this.callService(e, direction > 0 ? 'volume_up' : 'volume_down', { entity_id: id });
      }
    }
  }

  seek(e: Event, position: number): void {
    if (!this.canSeek || !Number.isFinite(position)) return;
    this.callService(e, 'media_seek', { seek_position: Math.max(0, Math.min(position, (this.attributes.media_duration ?? 0))) });
  }

  private get volumeTargets(): string[] {
    const { sync_volume, entities } = this.config.speaker_group;
    if (!sync_volume || !this.isGrouped) return [this.id];
    const members = this.group.filter(id => id !== this.groupId &&
      (!entities.length || entities.some(entry => entry.entity_id === id)));
    return [...new Set([this.id, ...members])];
  }

  private setTargetVolume(e: Event, entity_id: string, volume: number): void {
    const { entities } = this.config.speaker_group;
    const offset = (id: string) => entities.find(entry => entry.entity_id === id)?.volume_offset || 0;
    const level = volume + (offset(entity_id) - offset(this.id)) / 100;
    this.callService(e, 'volume_set', { entity_id, volume_level: Math.min(Math.max(level, 0), 1) });
  }

  setVolume(e: Event, volume: number): void {
    for (const id of this.volumeTargets) {
      if (this.supportsFeature(Feature.VOLUME_SET, id)) this.setTargetVolume(e, id, volume);
    }
  }

  join(e: Event, ids: string[]): void {
    // Some integrations replace the group with the supplied members.
    const members = new Set([...this.group, ...ids]);
    members.delete(this.groupId);
    if (members.size) this.callService(e, 'join', { entity_id: this.groupId, group_members: [...members] });
  }

  unjoin(e: Event, entity_id: string | string[]): void {
    this.callService(e, 'unjoin', { entity_id });
  }

  callService(e: Event, service: string, inOptions?: Record<string, unknown>): void {
    e.stopPropagation();
    this.hass.callService('media_player', service, {
      entity_id: this.id,
      ...inOptions,
    });
  }
}
