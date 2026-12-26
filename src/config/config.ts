import { CONTROLS, DEFAULT_CONTROLS, DEFAULT_GROUP, DEFAULT_MODES, DEFAULT_VISIBILITY, GROUP_DISPLAYS, IDLE_STATES, MODE_OPTIONS } from '../const';
import type { CardConfig, ResolvedConfig, Speaker, PlayerModes } from './types';

export function hasGroupButton(display: unknown) {
  return display === 'collapsed' || display === 'expanded';
}

export function playerModes(config: CardConfig): PlayerModes {
  const modes: PlayerModes = { ...DEFAULT_MODES };
  for (const [key, value] of Object.entries(config)) {
    if (!Object.hasOwn(modes, key) || value == null) continue;
    // YAML 1.1 reads an unquoted off as false.
    Object.assign(modes, { [key]: value === false ? 'off' : value });
  }
  modes.jump = Math.max(1, Number(modes.jump) || DEFAULT_MODES.jump);
  return modes;
}

export function speakerEntries(entities: (string | Speaker)[] = []) {
  return entities.map(item => typeof item === 'string' ? { entity_id: item } : item);
}

function validateList(name: string, values: readonly string[] | undefined, options: readonly string[]): void {
  if (values == null) return;
  if (!Array.isArray(values) || values.some(value => !options.includes(value)) || new Set(values).size !== values.length) {
    throw new Error(`${name} must be a list of unique values from ${options.join(', ')}.`);
  }
}

function validateMode(name: string, value: unknown, options: readonly string[]) {
  if (typeof value !== 'string' || !options.includes(value)) {
    throw new Error(`${name} must be one of: ${options.join(', ')}.`);
  }
}

const validate = (config: CardConfig, modes: PlayerModes): void => {
  if (typeof config.entity !== 'string') {
    throw new Error('You need to specify the required entity option.');
  }

  if (config.entity.split('.')[0] !== 'media_player') {
    throw new Error('Specify an entity from within the media_player domain.');
  }

  if (typeof config.type === 'undefined') {
    throw new Error('You need to specify the required type option.');
  }

  for (const key of Object.keys(MODE_OPTIONS) as (keyof typeof MODE_OPTIONS)[]) {
    validateMode(key, modes[key], MODE_OPTIONS[key]);
  }
  const group = config.speaker_group;
  if (group && typeof group === 'object' && group.display !== undefined) {
    validateMode('speaker_group.display', group.display, GROUP_DISPLAYS);
  }
  validateList('controls', config.controls, CONTROLS);
  validateList('idle_view.states', config.idle_view?.states, IDLE_STATES);

  const fields = config.state_content;
  if (
    fields != null &&
    typeof fields !== 'string' &&
    !(Array.isArray(fields) && fields.every((field) => typeof field === 'string'))
  ) {
    throw new Error('state_content must be a string or a list of strings.');
  }
};

export const generateConfig = (config: CardConfig): ResolvedConfig => {
  const modes = playerModes(config);
  validate(config, modes);
  const group = config.speaker_group && typeof config.speaker_group === 'object' ? config.speaker_group : {};
  const controls = config.controls ?? DEFAULT_CONTROLS;
  return {
    tap_action: { action: 'more-info' },
    ...DEFAULT_VISIBILITY,
    ...config,
    ...modes,
    controls,
    collapse: !controls.length || modes.volume === 'off',
    flow: config.show_icon === false && config.show_name === false && modes.info === 'off',
    speaker_group: {
      ...DEFAULT_GROUP,
      ...group,
      enabled: Boolean(config.speaker_group),
      entities: speakerEntries(group.entities),
    },
    shortcuts: config.shortcuts ?? {},
    max_volume: Number(config.max_volume) || 100,
    min_volume: Number(config.min_volume) || 0,
  };
};
