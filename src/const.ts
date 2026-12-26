export const DEFAULT_VISIBILITY = {
  embedded: false,
  adaptive_color: false,
  show_name: true,
  show_icon: true,
  state_color: false,
  show_state: true,
  show_source_name: false,
  show_sound_mode_name: false,
  show_volume_level: false,
};

export const CONTROLS = [
  'previous', 'play_pause', 'play_stop', 'stop', 'next', 'shuffle', 'repeat', 'jump_backward', 'jump_forward',
] as const;
export const DEFAULT_CONTROLS = ['previous', 'play_pause', 'next'] as const;
export const IDLE_STATES = ['idle', 'paused', 'standby'] as const;

export const GROUP_DISPLAYS = ['collapsed', 'expanded', 'always', 'hidden'] as const;
export const DEFAULT_GROUP = { display: 'collapsed', show_count: true } as const;

const BUTTON_VISIBILITY = ['auto', 'always', 'off'] as const;

export const MODE_OPTIONS = {
  power: ['toggle', 'on_off', 'off'],
  media_browser: BUTTON_VISIBILITY,
  source: BUTTON_VISIBILITY,
  sound_mode: BUTTON_VISIBILITY,
  info: ['off', 'auto', 'short', 'scroll'],
  volume: ['off', 'slider', 'buttons'],
  volume_button: ['mute', 'off', 'play_pause', 'play_stop', 'stop', 'next'],
  progress: ['off', 'bar', 'time', 'remaining'],
  artwork: ['thumbnail', 'cover', 'full_cover', 'full_cover_fit', 'material', 'off'],
} as const;

export const DEFAULT_MODES = {
  artwork: 'thumbnail',
  power: 'toggle',
  media_browser: 'auto',
  source: 'auto',
  sound_mode: 'off',
  info: 'auto',
  volume: 'slider',
  volume_button: 'mute',
  progress: 'bar',
  jump: 10,
} as const;

export const ICON = {
  BROWSE_MEDIA: 'mdi:play-box-multiple',
  SOUND_MODE: 'mdi:music-note-eighth',
  SOURCE: 'mdi:login-variant',
  GROUP: 'mdi:speaker-multiple',
  MUTED: 'mdi:volume-off',
  VOLUME: 'mdi:volume-high',
  NEXT: 'mdi:skip-next',
  PLAY: 'mdi:play',
  PAUSE: 'mdi:pause',
  POWER: 'mdi:power',
  PREV: 'mdi:skip-previous',
  SHUFFLE: 'mdi:shuffle',
  REPEAT: {
    off: 'mdi:repeat-off',
    one: 'mdi:repeat-once',
    all: 'mdi:repeat',
  },
  STOP: 'mdi:stop',
  VOL_DOWN: 'mdi:volume-minus',
  VOL_UP: 'mdi:volume-plus',
  FAST_FORWARD: 'mdi:fast-forward',
  REWIND: 'mdi:rewind',
};
