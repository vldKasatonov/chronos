import { EVENT_COLORS } from './eventColors';

const MAX_COLORS = 3;
const soften = (color) => `color-mix(in srgb, ${(EVENT_COLORS[color] ?? EVENT_COLORS.blue).bg} 55%, #ffffff)`;

export function getDayFill(events) {
    const colors = [...new Set(events.map((event) => event.color))].slice(0, MAX_COLORS).map(soften);
    if (colors.length < 2) return colors[0];
    const share = 100 / colors.length;
    const stops = colors.map((color, index) => `${color} ${index * share}% ${(index + 1) * share}%`);
    return `linear-gradient(180deg, ${stops.join(', ')})`;
}
