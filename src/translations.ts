import type { HomeAssistant } from './types';
import ca from './translations/ca.json';
import cs from './translations/cs.json';
import de from './translations/de.json';
import en from './translations/en.json';
import es from './translations/es.json';
import fi from './translations/fi.json';
import fr from './translations/fr.json';
import he from './translations/he.json';
import hu from './translations/hu.json';
import is from './translations/is.json';
import it from './translations/it.json';
import nl from './translations/nl.json';
import no from './translations/no.json';
import pl from './translations/pl.json';
import pt from './translations/pt.json';
import ru from './translations/ru.json';
import sk from './translations/sk.json';
import sv from './translations/sv.json';
import uk from './translations/uk.json';
import zh from './translations/zh.json';

const translations: Record<string, Record<string, Record<string, string>>> = {
  ca, cs, de, en, es, fi, fr, he, hu, is, it, nl, no, pl, pt, ru, sk, sv, uk, zh,
  cz: cs, nb: no,
} satisfies Record<string, typeof en>;

export default function translate(hass: HomeAssistant, key: string): string {
  const language = hass.language || 'en';
  const [section, label] = key.split('.');
  const lookup = (lang: string) => translations[lang]?.[section]?.[label];
  return lookup(language) || lookup(language.split('-')[0]) || lookup('en') || key;
}
