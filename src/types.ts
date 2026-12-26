import type {
  Context,
  HassEntities,
  HassEntityAttributeBase,
  HassEntityBase,
  HassServiceTarget,
} from 'home-assistant-js-websocket';
import type { EntityName } from './config/types';

declare global {
  interface Window {
    customCards?: Record<string, unknown>[];
    loadCardHelpers(): Promise<{ importMoreInfoControl(domain: string): void }>;
  }
}

export interface HomeAssistant {
  localize(key: string): string;
  formatEntityName?(entity: MediaPlayerEntity, name?: EntityName): string;
  formatEntityState?(entity: MediaPlayerEntity): string;
  formatEntityAttributeValue?(entity: MediaPlayerEntity, attribute: string, value?: unknown): string;
  hassUrl(picture: string): string;
  states: HassEntities;
  language: string;
  entities?: Record<string, { platform: string }>;
  devices?: unknown;
  areas?: unknown;
  floors?: unknown;
  callService(
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>,
    target?: HassServiceTarget,
  ): Promise<{ context: Context }>;
}

export const enum MediaPlayerFeature {
  PAUSE = 1,
  SEEK = 2,
  VOLUME_SET = 4,
  VOLUME_MUTE = 8,
  PREVIOUS_TRACK = 16,
  NEXT_TRACK = 32,
  TURN_ON = 128,
  TURN_OFF = 256,
  VOLUME_STEP = 1024,
  STOP = 4096,
  PLAY = 16384,
  SHUFFLE_SET = 32768,
  BROWSE_MEDIA = 131072,
  REPEAT_SET = 262144,
  GROUPING = 524288,
}

type PlayerState = 'playing' | 'paused' | 'idle' | 'off' | 'on' | 'unavailable' | 'unknown' | 'standby';

export interface MediaPlayerEntity extends HassEntityBase {
  attributes: MediaPlayerEntityAttributes;
  state: PlayerState;
}

export interface MediaPlayerEntityAttributes extends HassEntityAttributeBase {
  [attribute: string]: unknown;
  media_content_id?: string;
  media_content_type?: string;
  media_artist?: string;
  media_playlist?: string;
  media_series_title?: string;
  media_season?: string | number;
  media_episode?: string | number;
  app_name?: string;
  media_position_updated_at?: string | number | Date;
  media_duration?: number;
  media_position?: number;
  media_title?: string;
  icon?: string;
  entity_picture_local?: string;
  is_volume_muted?: boolean;
  volume_level?: number;
  source?: string;
  source_list?: string[];
  sound_mode?: string;
  sound_mode_list?: string[];
  repeat?: 'off' | 'all' | 'one';
  shuffle?: boolean;
  group_members?: string[];
}
