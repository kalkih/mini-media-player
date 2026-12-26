import { CONTROLS, DEFAULT_CONTROLS, DEFAULT_GROUP, DEFAULT_MODES, DEFAULT_VISIBILITY, GROUP_DISPLAYS, IDLE_STATES, MODE_OPTIONS } from '../const';
import translate from '../translations';
import { hasGroupButton, playerModes, speakerEntries } from './config';
import type { HomeAssistant } from '../types';
import type { CardConfig } from './types';

type Values = Record<string, unknown>;
type Labels = Record<string, string>;
interface FieldOptions {
  label?: string;
  context?: Values;
  helper?: string | true;
  required?: boolean;
  default?: number;
}

const mediaLabels: Labels = {
  media_browser: 'browse_media',
  source: 'source', sound_mode: 'sound_mode', previous: 'media_previous_track', next: 'media_next_track',
  play_pause: 'media_play_pause', stop: 'media_stop', shuffle: 'shuffle', repeat: 'repeat', mute: 'volume_mute',
};
const genericLabels = new Set([
  'entity', 'name', 'content', 'icon', 'show_name', 'show_icon', 'state_color',
  'minimum', 'maximum', 'interactions', 'tap_action',
]);

const player = { entity: { filter: { domain: 'media_player' } } };
const icon = { icon: {} };
const text = { text: {} };
const boolean = { boolean: {} };
const number = (min: number, max: number | undefined, unit?: string) => ({
  number: { mode: 'box', min, max, step: 1, unit_of_measurement: unit },
});
const buttonLabels = { auto: 'when_active', off: 'hide_button' };
const list = (fields: Values, label: string, description: string) => ({
  object: { multiple: true, fields, label_field: label, description_field: description },
});
const grid = (...fields: object[]) => ({
  type: 'grid', name: '', column_min_width: '160px', schema: fields.filter(Boolean),
});

export function createEditorForm(hass: HomeAssistant, input: CardConfig) {
  const config = { ...input, ...playerModes(input) };
  const t = (key: string) => {
    if (genericLabels.has(key)) return hass.localize(`ui.panel.lovelace.editor.card.generic.${key}`);
    if (mediaLabels[key]) return hass.localize(`ui.card.media_player.${mediaLabels[key]}`);
    if (key === 'state_content') return hass.localize('ui.panel.lovelace.editor.card.tile.state_content');
    if (IDLE_STATES.some(state => state === key)) {
      return hass.localize(`component.media_player.entity_component._.state.${key}`) || translate(hass, `editor.${key}`);
    }
    return translate(hass, `editor.${key}`);
  };
  const data: Values = {};
  const defaults: Values = {
    ...DEFAULT_VISIBILITY, ...DEFAULT_MODES, controls: DEFAULT_CONTROLS,
    'speaker_group.display': DEFAULT_GROUP.display,
    'speaker_group.show_count': DEFAULT_GROUP.show_count,
  };
  const group = config.speaker_group;
  const shortcuts = config.shortcuts || {};
  const action = config.tap_action;
  const tts = config.tts;
  const provider = tts && 'entity' in tts ? tts.entity : undefined;

  // HA receives flat field names. Keep the nested YAML structure when saving.
  const field = (name: string, selector: Values, options: FieldOptions = {}) => {
    const path = name.split('.');
    const { label = path.at(-1)!, helper, ...rest } = options;
    const value = path.reduce<unknown>((obj, key) => (obj as Values | undefined)?.[key], config);
    data[name] = value ?? defaults[name];
    return { name, selector, label: t(label), helper: helper && t(helper === true ? `${label}_hint` : helper), ...rest };
  };
  const toggle = (name: string, options?: FieldOptions) => {
    defaults[name] ??= false;
    return field(name, boolean, options);
  };
  const select = (values: readonly string[], settings: Values = {}, labels: Labels = {}) => ({
    select: {
      ...(!settings.reorder && { mode: 'dropdown' }),
      ...settings,
      options: values.map(value => ({ value, label: t(labels[value] ?? value) })),
    },
  });
  const mode = (name: keyof typeof MODE_OPTIONS, labels?: Labels) => field(name, select(MODE_OPTIONS[name], {}, labels));
  const panel = (name: string, symbol: string, fields: unknown[], label = name) => ({
    type: 'expandable', name, label: t(label), icon: `mdi:${symbol}`, flatten: true, schema: fields.filter(Boolean),
  });
  const shortcutsList = (buttons: boolean) => list({
    type: {
      label: t('type'), required: true,
      selector: select(['source', 'sound_mode', 'music', 'playlist', 'channel', 'video', 'tvshow', 'episode', 'service'],
        { custom_value: true }),
    },
    id: { label: t('identifier'), description: t('identifier_hint'), selector: text, required: true },
    name: { label: t('label'), description: t('shortcut_hint'), selector: text },
    icon: { label: t('icon'), selector: icon },
    ...(buttons && {
      image: { label: t('image_url'), selector: text },
      cover: { label: t('cover_url'), selector: text },
    }),
  }, 'id', 'name');

  const schema = [
    field('entity', player, { required: true }),

    panel('content', 'text-short', [
      grid(toggle('show_name'), toggle('show_icon')),
      data.show_name && field('name', { entity_name: {} }, { context: { entity: 'entity' } }),
      data.show_icon && field('icon', icon, { context: { icon_entity: 'entity' } }),
      mode('info'),
      config.info !== 'off' && field('state_content', { ui_state_content: {} }, {
        context: { filter_entity: 'entity' }, helper: true,
      }),
      toggle('show_state'),
    ]),

    panel('appearance', 'palette-outline', [
      mode('artwork'),
      typeof config.artwork === 'string' && config.artwork.includes('cover') && toggle('adaptive_color'),
      data.show_icon && toggle('state_color'),
      toggle('embedded', { helper: true }),
    ]),

    panel('header', 'tune-variant', [
      mode('power', buttonLabels),
      mode('media_browser', buttonLabels),
      mode('source', buttonLabels),
      config.source !== 'off' && toggle('show_source_name'),
      mode('sound_mode', buttonLabels),
      config.sound_mode !== 'off' && toggle('show_sound_mode_name'),
    ]),

    panel('playback_section', 'play-circle-outline', [
      field('controls', select(CONTROLS, { multiple: true, reorder: true }), { helper: true }),
      mode('progress'),
      config.progress !== 'off' && (config.controls ?? DEFAULT_CONTROLS).some(id => id.startsWith('jump_')) &&
        field('jump', number(1, undefined, t('seconds'))),
    ]),

    panel('volume_section', 'volume-high', [
      mode('volume'),
      config.volume !== 'off' && mode('volume_button'),
      config.volume !== 'off' && toggle('show_volume_level'),
      config.volume === 'slider' && grid(
        field('min_volume', number(0, (config.max_volume ?? 100) - 1, '%'), { label: 'minimum', default: 0 }),
        field('max_volume', number(Number(config.min_volume || 0) + 1, 100, '%'), { label: 'maximum', default: 100 }),
      ),
      config.volume !== 'off' && field('volume_step', number(1, 100, '%')),
    ]),

    panel('interactions', 'gesture-tap', [
      field('tap_action', {
        ui_action: {
          default_action: 'more-info',
          actions: ['more-info', 'navigate', 'url', 'perform-action', 'none'],
        },
      }, {
        context: { entity_id: 'entity' },
        helper: action?.action === 'fire-dom-event' ? 'event_hint' : undefined,
      }),
      (!action || action.action === 'more-info') &&
        field('tap_action.entity', { entity: {} }, { label: 'action_entity', helper: true }),
      action?.action === 'url' && toggle('tap_action.new_tab'),
    ]),

    panel('shortcuts', 'view-grid-outline', [
      field('shortcuts.buttons', shortcutsList(true)),
      shortcuts.buttons?.length && field('shortcuts.columns', number(1, 6), { default: 2 }),
      field('shortcuts.list', shortcutsList(false)),
      shortcuts.list?.length && field('shortcuts.label', text, { label: 'list_label' }),
      toggle('shortcuts.hide_when_off'),
    ]),

    panel('speakers', 'speaker-multiple', [
      toggle('speaker_group', { label: 'enable_group' }),
      group && field('speaker_group.entities', list({
        entity_id: { label: t('speaker'), selector: player, required: true },
        name: { label: t('name'), selector: text },
      }, 'entity_id', 'name'), { label: 'speakers', helper: true }),
      group && toggle('speaker_group.sync_volume'),
      group && field('speaker_group.display', select(GROUP_DISPLAYS, {}, { always: 'always_expanded' })),
      group && toggle('speaker_group.show_count'),
      group && hasGroupButton(data['speaker_group.display']) && field('speaker_group.icon', icon, { label: 'group_icon' }),
    ], 'speaker_groups'),

    panel('idle', 'sleep', [
      field('idle_view.states', select(IDLE_STATES, { multiple: true }), { label: 'idle_states' }),
      field('idle_view.after', number(1, undefined, t('minutes')), { helper: true }),
    ], 'idle_view'),

    panel('speech', 'account-voice', [
      field('tts.entity', {
        entity: { filter: { domain: 'tts' }, multiple: Array.isArray(provider) },
      }, { label: 'speech_provider', helper: tts && 'action' in tts ? 'tts_action_hint' : 'tts_hint' }),
      provider && field('tts.language', text),
    ], 'tts'),
  ];

  data.speaker_group = Boolean(group);
  if (typeof group === 'object' && group?.entities) data['speaker_group.entities'] = speakerEntries(group.entities);
  return { schema, data, defaults };
}

// Copy only the edited branch so YAML-only options and untouched defaults survive.
function withValue<T extends object>(config: T, [key, ...rest]: string[], value: unknown): T {
  const result = { ...config };
  const fields = result as Values;
  if (rest.length) {
    const child = withValue(typeof fields[key] === 'object' ? fields[key] as Values : {}, rest, value);
    if (Object.keys(child).length) fields[key] = child;
    else if (key === 'speaker_group') fields[key] = true;
    else delete fields[key];
  } else if (value === undefined) {
    delete fields[key];
  } else {
    fields[key] = value;
  }
  return result;
}

export function updateConfig(config: CardConfig, { data, defaults }: ReturnType<typeof createEditorForm>, changes: Values): CardConfig {
  const name = Object.keys(data).find((key) => key in changes && changes[key] !== data[key]);
  if (!name) return config;
  let value = changes[name];
  if (name === 'entity' && !value) return config;
  if (name === 'controls') {
    // An empty list explicitly hides all playback controls.
    const controls = Array.isArray(value) ? value : [];
    value = controls.join() === DEFAULT_CONTROLS.join() ? undefined : controls;
  } else if (value == null || value === '' || value === defaults[name] || (Array.isArray(value) && !value.length)) {
    value = undefined;
  }

  if (name === 'tap_action.entity' && !config.tap_action && typeof value === 'string') {
    return { ...config, tap_action: { action: 'more-info', entity: value } };
  }
  if (name === 'speaker_group.entities' && Array.isArray(value)) {
    value = value.map(item => Object.keys(item).length === 1 && item.entity_id ? item.entity_id : item);
  }
  if (name === 'tts.entity') {
    if (!value) return withValue(config, ['tts'], undefined);
    if (!config.tts || 'action' in config.tts) {
      return { ...config, tts: { entity: value as string | string[] } };
    }
  }

  return withValue(config, name.split('.'), value);
}
