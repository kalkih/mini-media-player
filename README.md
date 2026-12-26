# Mini Media Player

[![Release](https://img.shields.io/github/v/release/kalkih/mini-media-player?style=flat-square)](https://github.com/kalkih/mini-media-player/releases/latest)
[![Build](https://github.com/kalkih/mini-media-player/actions/workflows/build.yml/badge.svg)](https://github.com/kalkih/mini-media-player/actions/workflows/build.yml)

A compact media player card for Home Assistant dashboards. Control playback, browse media, switch sources and group speakers from one card. Choose what to show in the visual editor or configure the card in YAML.

<img src="docs/screenshots/artwork-tv.png" width="480" alt="Two music players in cover and material modes, followed by a TV with a nine-button remote over the artwork">

[Install](#installation) · [Quick start](#quick-start) · [Configuration](#configuration) · [Upgrading from 1.x](#upgrading-from-1x) · [Development](#development)

## Installation

[![Open Mini Media Player in the Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=kalkih&repository=mini-media-player&category=plugin)

The card supports **Home Assistant 2026.9 or later**. The built-in [Marketplace](https://www.home-assistant.io/integrations/marketplace/) requires **2026.11 or later** and an administrator account.

1. Use the button above or open **Settings → Marketplace** and search for **Mini Media Player**.
2. Select **Install**, review the version and confirm.
3. Reload your browser. If Home Assistant requests a restart, do that first.

Marketplace registers the dashboard resource automatically. If you manage dashboard resources in YAML, copy the resource shown in the install dialog.

Updates appear under **Settings → Updates**. If you're upgrading from 1.x, [review the configuration changes](#upgrading-from-1x) first.

## Quick start

[Edit your dashboard](https://www.home-assistant.io/dashboards/cards/), select **Add card**, search for **Mini Media Player** and choose a media player. Select **Save** to use the defaults.

In the code editor, only two fields are required. Replace the example entity with your own.

```yaml
type: custom:mini-media-player
entity: media_player.living_room
```

For a compact music player with album art, a scrolling title and two source buttons, try this configuration. Replace the source names with ones your player offers.

```yaml
type: custom:mini-media-player
entity: media_player.living_room
artwork: cover
adaptive_color: true
info: scroll
state_content:
  - media_artist
  - media_title
shortcuts:
  buttons:
    - type: source
      id: TV
      name: TV
      icon: mdi:television
    - type: source
      id: Bluetooth
      name: Bluetooth
      icon: mdi:bluetooth
```

## Configuration

[Content](#content) · [Appearance](#appearance) · [Header buttons](#header-buttons) · [Playback](#playback) · [Volume](#volume) · [Tap actions](#tap-actions) · [Shortcuts](#shortcuts) · [Speaker groups](#speaker-groups) · [Idle view](#idle-view) · [Text to speech](#text-to-speech) · [Theming](#theming)

The sections below follow the visual editor. Drag items to reorder them. YAML snippets in this section extend the basic card unless they include their own `type`. Quote `'off'` so YAML treats it as a string.

### Content

| Option | Default | Description |
| --- | --- | --- |
| `name` | Entity name | Custom text or a list of name parts. |
| `icon` | Entity icon | Override the icon, for example `mdi:speaker`. |
| `show_name` | `true` | Show the player name. |
| `show_icon` | `true` | Show the icon or thumbnail. |
| `show_state` | `true` | Show idle and unavailable labels. |
| `info` | `auto` | Fit the layout automatically, use `short` for one line, `scroll` for long titles or `'off'` to hide media information. |
| `state_content` | Automatic | One attribute or an ordered list of fields for the second line. |

By default, the card shows the title, artist, series, season, episode and channel when available. Movies omit season and episode. The app name appears if all other fields are empty.

With `state_content`, you can mix entity attributes with `state`, `last_changed` and `last_updated`. Empty fields are skipped. The card separates values with a middle dot, as in *Artist · Title · Album*.

Use [structured names](https://contributors.home-assistant.io/frontend/reference/hass-object/#formatentityname) to follow renames in Home Assistant. Combine `entity`, `device`, `area` and `floor` in any order. To add literal text, use `type: text` and set the `text` field.

```yaml
name:
  - type: area
  - type: entity
state_content:
  - media_artist
  - media_title
  - media_album_name
```

### Appearance

<img src="docs/screenshots/player.png" width="480" alt="Thumbnail mode shows the album cover in place of the player icon next to the Living Room name.">

| Option | Default | Description |
| --- | --- | --- |
| `artwork` | `thumbnail` | Choose how to display the current artwork. |
| `adaptive_color` | `false` | Adjust text contrast in the three cover modes. |
| `state_color` | `false` | Use the accent color for the active player's icon. |
| `embedded` | `false` | Remove the background, border and shadow and reduce padding inside a parent card. |

| Artwork mode | Result |
| --- | --- |
| `thumbnail` | Replace the entity icon with the artwork. |
| `cover` | Place the artwork behind the controls. |
| `full_cover` | Expand the card and crop the artwork to fill it. |
| `full_cover_fit` | Fit the entire image without cropping. |
| `material` | Show artwork on the right and match the background and text to its colors. |
| `'off'` | Keep the entity icon and hide artwork. |

### Header buttons

| Option | Default | Description |
| --- | --- | --- |
| `power` | `toggle` | Call `media_player.toggle`, use `on_off` for separate on and off commands or `'off'` to hide the button. |
| `media_browser` | `auto` | Open the Home Assistant media browser for this player. |
| `source` | `auto` | Choose a source from a searchable list. |
| `show_source_name` | `false` | Show the current source next to its icon. |
| `sound_mode` | `'off'` | Choose a sound mode. |
| `show_sound_mode_name` | `false` | Show the current sound mode next to its icon. |

For `media_browser`, `source` and `sound_mode`, `auto` hides the button when the player is off, unavailable or in [idle view](#idle-view). Use `always` to keep it visible whenever the feature is available, or `'off'` to hide it. Pickers require a nonempty list from the player.

### Playback

| Option | Default | Description |
| --- | --- | --- |
| `controls` | `[previous, play_pause, next]` | Ordered list of buttons. Use `[]` to hide playback controls. |
| `progress` | `bar` | Show the bar alone, add elapsed and total time with `time`, include time left with `remaining` or hide progress with `'off'`. |
| `jump` | `10` | Seconds per skip button press. |

Choose each control at most once. Available controls are `previous`, `play_pause`, `play_stop`, `stop`, `next`, `shuffle`, `repeat`, `jump_backward` and `jump_forward`. Playback and power buttons appear only when the player supports the corresponding action. Players with an assumed state show separate play and pause buttons for `play_pause`.

For podcasts, add 30-second skips and time remaining. Skip buttons require progress tracking and seek support. Without seek support, the progress bar is read-only.

```yaml
controls:
  - jump_backward
  - play_pause
  - jump_forward
jump: 30
progress: remaining
```

### Volume

| Option | Default | Description |
| --- | --- | --- |
| `volume` | `slider` | Choose `slider`, `buttons` or `'off'`. Players that only support volume steps use buttons automatically. |
| `volume_button` | `mute` | Action beside the volume control. Choose `mute`, `play_pause`, `play_stop`, `stop`, `next` or `'off'`. |
| `show_volume_level` | `false` | Show the volume percentage. |
| `volume_step` | Player default | Step in percentage points (1–100) for players that support setting a level. The slider defaults to 1. |
| `min_volume` | `0` | Lower end of the slider, in percent. |
| `max_volume` | `100` | Upper end of the slider, in percent. |

For a single row, set `volume: 'off'` to keep playback controls or `controls: []` to keep volume controls. When embedding multiple players, set `embedded: true` on each one.

```yaml
type: entities
entities:
  - type: custom:mini-media-player
    entity: media_player.living_room
    embedded: true
    volume: 'off'
  - type: custom:mini-media-player
    entity: media_player.kitchen
    embedded: true
    controls: []
```

### Tap actions

Tapping the card opens the player's details by default. Set `tap_action.action` to change this behavior.

| Action | Settings |
| --- | --- |
| `more-info` | Set `entity` to open details for a different entity. |
| `perform-action` | Set `perform_action` to an action ID and optionally supply `target` and `data`. |
| `navigate` | Set `navigation_path` to a dashboard path. |
| `url` | Set `url_path` and optionally `new_tab: true`. |
| `fire-dom-event` | Dispatch an `ll-custom` event with the action configuration (YAML only). |
| `none` | Disable the card tap. |

```yaml
tap_action:
  action: perform-action
  perform_action: media_player.media_play_pause
  target:
    entity_id: media_player.living_room
```

For haptic feedback in supported apps, set `tap_action.haptic` in YAML to `success`, `warning`, `failure`, `light`, `medium`, `heavy` or `selection`.

### Shortcuts

Use `shortcuts.buttons` for frequent actions and `shortcuts.list` for a searchable menu. You can use both on the same card.

<img src="docs/screenshots/shortcuts.png" width="480" alt="Six source shortcuts in two rows with Spotify highlighted as the active source">

```yaml
shortcuts:
  columns: 2
  buttons:
    - name: Morning
      icon: mdi:weather-sunny
      type: service
      id: script.morning_music
      data:
        entity_id: media_player.living_room
    - name: Cinema
      type: sound_mode
      id: Movie
  label: Sources
  list:
    - type: source
      id: TV
    - type: source
      id: Bluetooth
```

Each item needs a `type` and an `id`. For `source` and `sound_mode`, use the exact name reported by the player. For `service`, use a full action ID and pass any parameters in `data` (YAML only). Other types, such as `music`, `playlist`, `channel` and `video`, go to `media_player.play_media` with the media ID or URL.

- Add a `name` or `icon` to each button. Buttons also accept an `image` URL and a background `cover` URL.
- `columns` sets the maximum number of buttons per row (1–6, default 2). The menu `label` defaults to the localized name for shortcuts.
- `hide_when_off: true` hides shortcuts when the player is off. They remain visible in idle view.
- Source and sound mode shortcuts highlight the current selection automatically. In YAML, set `shortcuts.attribute` to compare every item ID with a different player attribute.

### Speaker groups

Set `speaker_group: true` to discover speakers from the same integration that support [grouping](https://www.home-assistant.io/actions/media_player.join/). Select the group button to add or remove speakers. **Group all** adds available speakers and keeps existing members. **Leave** removes the current player. **Ungroup** dissolves the entire group, including members outside a custom list.

<img src="docs/screenshots/speaker-groups.png" width="480" alt="Expanded speaker group with Living Room, Kitchen and Dining Room connected and Bedroom available to join">

For a fixed list with synchronized volume, use a group object.

```yaml
speaker_group:
  display: expanded
  sync_volume: true
  entities:
    - media_player.living_room
    - entity_id: media_player.kitchen
      name: Kitchen
      volume_offset: 5
```

| Option | Default | Description |
| --- | --- | --- |
| `display` | `collapsed` | Start `collapsed` or `expanded` with a toggle button. Use `always` for an open list without a button, or `hidden` to hide both. |
| `entities` | Automatic | Ordered speaker IDs or objects with `entity_id`, optional `name` and optional `volume_offset` in percentage points (YAML only). |
| `sync_volume` | `false` | Sync volume and mute with current group members, limited to listed speakers if specified. Works with `display: hidden`. |
| `show_count` | `true` | Show the number of additional group members next to the player name. |
| `icon` | `mdi:speaker-multiple` | Group button icon. |
| `entity` | Card entity | Use a different player for group membership and discovery (YAML only). |
| `supports_master` | `false` | When the integration lists the coordinator first, restrict group changes to that player. Other players can still leave (YAML only). |

### Idle view

Use `idle_view.states` to simplify the card immediately in selected states (`idle`, `paused` or `standby`). The optional `after` timeout works independently. It counts minutes since `media_position_updated_at` while playback is inactive and requires the player to report that timestamp.

This example enters idle view immediately on idle or standby, and after five minutes on pause.

```yaml
idle_view:
  states:
    - idle
    - standby
  after: 5
```

### Text to speech

Select a speech provider in the editor or set `tts.entity` to a TTS entity. The card sends your text to [`tts.speak`](https://www.home-assistant.io/actions/tts.speak/) and plays it on the card's player.

```yaml
tts:
  entity: tts.example_provider
  language: en
```

The provider supplies the default language. In YAML, use `media_player_entity_id` to change the output, `cache` to control caching and `options` for provider-specific settings.

For a custom action, use `tts.action` instead of `tts.entity`. The card passes the text as `message` and the player as `entity_id`. Use `message_field` to change the text field. If `data` contains `entity_id`, `target` or `media_player_entity_id`, the card uses that target.

For example, if your Home Assistant script accepts `message` and `entity_id`, use its action ID.

```yaml
tts:
  action: script.announce_message
```

```yaml
tts:
  action: notify.alexa_media
  data:
    target: media_player.echo
    data:
      type: announce
```

Selecting a provider in the editor replaces a custom action. Clearing the provider removes the entire `tts` section.

### Theming

Set these variables in your Home Assistant theme. Colors follow the active theme unless overridden. Adaptive artwork colors take precedence when available.

| Variable | Controls |
| --- | --- |
| `mini-media-player-base-color` | Text and controls |
| `mini-media-player-accent-color` | Active controls and progress |
| `mini-media-player-icon-color` | Entity icon |
| `mini-media-player-button-color` | Filled buttons and the TTS field over artwork |
| `mini-media-player-overlay-color` | Artwork overlay, default `rgba(0, 0, 0, 0.5)` |
| `mini-media-player-overlay-color-stop` | Full cover gradient stop, default `25%` |
| `mini-media-player-overlay-base-color` | Text and icons over artwork, default white |
| `mini-media-player-overlay-accent-color` | Accent over artwork |
| `mini-media-player-media-cover-info-color` | Media information over artwork |
| `mini-media-player-background-opacity` | Card background opacity, default `1` |
| `mini-media-player-artwork-opacity` | Artwork opacity, default `1` |
| `mini-media-player-progress-height` | Progress bar height, default `6px` or `4px` when embedded |
| `mini-media-player-button-size` | Main button size, default `48px` at scale 1 |
| `mini-media-player-name-font-weight` | Player name weight, defaults to the Tile card weight |
| `mini-media-player-scale` | Overall scale, default `1` |

## Upgrading from 1.x

**Update existing cards manually.** Back up your dashboard YAML before upgrading to 2.x. The card no longer translates old settings automatically.

| Previous setting | New configuration |
| --- | --- |
| `group` | Rename to `embedded`. Speaker grouping uses `speaker_group`. |
| `hide.name`, `hide.icon`, `hide.state_label` | Invert the values and use `show_name`, `show_icon`, `show_state`. |
| `hide.icon_state`, `hide.volume_level` | Invert the values and use `state_color`, `show_volume_level`. |
| `hide.power`, `show_power`, `toggle_power` | Use `power: 'off'` to hide the button, `power: on_off` for separate commands or `power: toggle` for the default. |
| `hide.source`, `hide.sound_mode`, `hide.info` | Set `source`, `sound_mode` or `info` to `'off'`. Replace `info: default` with `info: auto`. |
| `source` or `sound_mode` set to `default`, `icon` or `full` | Use `always` for continuous visibility or `auto` for active players only. For `full`, enable `show_source_name` or `show_sound_mode_name`. |
| `sound_mode: auto` | Visibility now follows player activity. Enable `show_sound_mode_name` to show the name. |
| `artwork` | Rename `default` to `thumbnail`, `full-cover` to `full_cover`, `full-cover-fit` to `full_cover_fit` and `none` to `'off'`. |
| `hide.controls`, individual playback flags, `playback` | List the buttons you want in [`controls`](#playback). Use `controls: []` to hide them all. |
| `hide.progress`, `hide.runtime`, `hide.runtime_remaining` | Choose a `progress` mode. |
| `hide.jump`, `jump_amount` | Add `jump_backward` or `jump_forward` to `controls` and set `jump` in seconds. |
| `hide.volume`, `volume_stateless` | Choose `volume: 'off'`, `slider` or `buttons`. |
| `hide.mute`, `replace_mute` | Choose `volume_button`. Replace `play` with `play_pause`. |
| `idle_view.when_idle`, `when_paused`, `when_standby` | List enabled states in `idle_view.states`. Keep `idle_view.after` for a timeout. |
| Shortcut `type: script` | Use `type: service` with a full ID such as `script.morning_music`. Supply `data.entity_id` if the script expects the player ID. |
| `speaker_group.expanded`, `speaker_group.show_button`, `hide.group_button` | Choose [`speaker_group.display`](#speaker-groups). Use `collapsed` or `expanded` with a button, `hidden` or `always` without one. |
| `speaker_group.show_group_count`, `speaker_group.group_mgmt_entity` | Rename to `speaker_group.show_count` and `speaker_group.entity`. |
| `sonos`, `speaker_group.platform` | Use `speaker_group` without a platform. Bose SoundTouch zone commands are no longer supported. |
| `tts.platform` | Choose [`tts.entity` or `tts.action`](#text-to-speech). Replace `entity_id: group` with explicit targets. |
| `tap_action` with `call-service`, `service`, `service_data` | Use `action: perform-action`, `perform_action` and `data`. Rename `tap_action.url` to `url_path`. |
| `scale` | Set `mini-media-player-scale` in your theme. |

Remove `background`, `icon_image`, `hide.artwork_border`, `hide.power_state`, `shortcuts.column_height` and `shortcuts.align_text`.

## Troubleshooting

- **Card missing after installation or update?** Check that Marketplace lists Mini Media Player as installed, then reload the browser. If you manage resources in YAML, verify the resource shown by Marketplace.
- **Missing controls?** Check the player's supported features and [header visibility](#header-buttons). Source and sound mode pickers need `source_list` and `sound_mode_list` respectively.
- **No progress bar?** Check that the player reports `media_position`, `media_position_updated_at` and `media_duration`.

## Development

Use Node.js 22.12 or newer and npm. The project uses Node.js 24 in CI. Open pull requests against [`dev`](https://github.com/kalkih/mini-media-player/tree/dev).

```sh
git clone --branch dev https://github.com/kalkih/mini-media-player.git
cd mini-media-player
npm ci
npm run build
```

`npm run build` runs lint and type checks, then writes `dist/mini-media-player-bundle.js`. Use `npm start` to watch files and serve the unminified bundle on port 5059. The development server allows cross-origin requests, so use it on a trusted network.

## Credits and license

Inspired by [Custom UI: Mini media player](https://community.home-assistant.io/t/custom-ui-mini-media-player/40135) by @c727 and [custom-lovelace](https://github.com/ciotlosm/custom-lovelace) by @ciotlosm.

[MIT License](LICENSE)
