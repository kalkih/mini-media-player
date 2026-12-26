import type { HomeAssistant } from '../types';
import type { TapAction } from '../config/types';

export function navigate(path: string) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
}

export default (node: HTMLElement, hass: HomeAssistant, actionConfig: TapAction, entityId: string) => {
  switch (actionConfig.action) {
    case 'more-info': {
      node.dispatchEvent(new CustomEvent('hass-more-info', {
        composed: true, bubbles: true, detail: { entityId: actionConfig.entity || entityId },
      }));
      break;
    }
    case 'navigate': {
      if (!actionConfig.navigation_path) return;
      navigate(actionConfig.navigation_path);
      break;
    }
    case 'perform-action': {
      if (!actionConfig.perform_action) return;
      const [domain, service] = actionConfig.perform_action.split('.', 2);
      hass.callService(domain, service, actionConfig.data, actionConfig.target);
      break;
    }
    case 'url': {
      const url = actionConfig.url_path;
      if (!url) return;
      if (actionConfig.new_tab) {
        window.open(url, '_blank');
      } else {
        window.location.href = url;
      }
      break;
    }
    case 'fire-dom-event': {
      node.dispatchEvent(new CustomEvent('ll-custom', { composed: true, bubbles: true, detail: actionConfig }));
      break;
    }
  }

  if (actionConfig.haptic) {
    node.dispatchEvent(new CustomEvent('haptic', { composed: true, detail: { haptic: actionConfig.haptic } }));
  }
};
