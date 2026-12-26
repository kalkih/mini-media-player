import type { CONTROLS, DEFAULT_VISIBILITY, GROUP_DISPLAYS, IDLE_STATES, MODE_OPTIONS } from '../const';

/** A `name` option: a plain string, or name parts resolved from the registry. */
export type EntityName = string | EntityNameItem | EntityNameItem[];

export type EntityNameItem =
  | { type: 'entity' | 'device' | 'area' | 'floor' }
  | { type: 'text'; text: string };

type PlaybackControls = readonly (typeof CONTROLS)[number][];
type PlayerOptions = PlayerModes & typeof DEFAULT_VISIBILITY & { controls: PlaybackControls };

export type PlayerModes = {
  [K in keyof typeof MODE_OPTIONS]: (typeof MODE_OPTIONS)[K][number];
} & { jump: number };

export interface CardConfig extends Partial<PlayerOptions> {
  type?: string;
  entity: string;
  name?: EntityName;
  icon?: string;
  tap_action?: TapAction;
  tts?: TtsConfig;
  state_content?: string | string[];
  volume_step?: number;
  max_volume?: number;
  min_volume?: number;
  idle_view?: IdleView;
  speaker_group?: boolean | SpeakerGroupConfig;
  shortcuts?: Shortcuts;
}

export type ResolvedConfig = Omit<CardConfig, 'speaker_group'> & PlayerOptions & {
  tap_action: TapAction;
  speaker_group: SpeakerGroup;
  shortcuts: Shortcuts;
  max_volume: number;
  min_volume: number;

  collapse: boolean;
  flow: boolean;
};

export interface Shortcuts {
  list?: Shortcut[];
  buttons?: Shortcut[];
  hide_when_off?: boolean;
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  label?: string;
  attribute?: string;
}

export interface Shortcut {
  type: string;
  id: string;
  name?: string;
  icon?: string;
  image?: string;
  cover?: string;
  data?: Record<string, unknown>;
}

export interface IdleView {
  states?: (typeof IDLE_STATES)[number][];
  after?: number;
}

export type TtsConfig =
  | {
      entity: string | string[];
      media_player_entity_id?: string | string[];
      language?: string;
      cache?: boolean;
      options?: Record<string, unknown>;
    }
  | {
      action: string;
      data?: Record<string, unknown>;
      message_field?: string;
    };

export interface TapAction {
  action: 'more-info' | 'navigate' | 'perform-action' | 'url' | 'fire-dom-event' | 'none';
  entity?: string;
  perform_action?: string;
  data?: Record<string, unknown>;
  target?: Record<string, unknown>;
  navigation_path?: string;
  url_path?: string;
  new_tab?: boolean;
  haptic?: 'success' | 'warning' | 'failure' | 'light' | 'medium' | 'heavy' | 'selection';
}

export interface SpeakerGroupConfig {
  entities?: (string | Speaker)[];
  sync_volume?: boolean;
  display?: (typeof GROUP_DISPLAYS)[number];
  show_count?: boolean;
  icon?: string;
  entity?: string;
  supports_master?: boolean;
}

export interface SpeakerGroup extends SpeakerGroupConfig {
  entities: Speaker[];
  enabled: boolean;
  display: (typeof GROUP_DISPLAYS)[number];
  show_count: boolean;
}

export interface Speaker {
  entity_id: string;
  name?: string;
  volume_offset?: number;
}
