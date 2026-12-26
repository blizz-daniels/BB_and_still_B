import { districts, stations } from '../../../world/emergency.ts';
import pins from './haven-pins.json' with { type: 'json' };
import survey from './projection.json' with { type: 'json' };

export function directory(template: string, layout: string, relief: string, models: string, haven: string) {
  const data = { stations, districts, pins, projection: survey.projection, relief, models, haven };
  const license = layout.slice(layout.indexOf('<!--'), layout.indexOf('-->') + 3);
  const fonts = layout
    .split('\n')
    .filter((l) => l.startsWith('@font-face'))
    .join('\n');
  return template
    .replace('__STYLE__', () => license + '<style>' + fonts + '</style>')
    .replace('__ATLAS__', () => JSON.stringify(data).replaceAll('<', '\\u003c'));
}
