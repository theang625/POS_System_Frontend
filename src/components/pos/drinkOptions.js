export const SIZE_OPTIONS = [
  { value: 'S', label: 'Small', short: 'S' },
  { value: 'M', label: 'Medium', short: 'M' },
  { value: 'L', label: 'Large', short: 'L' },
];

export const SUGAR_OPTIONS = ['0%', '25%', '50%', '75%', '100%'];

export const ICE_OPTIONS = ['No Ice', 'Less Ice', 'Normal Ice', 'Extra Ice'];

export function buildOptionsNote({ size, sugar, ice, customNote }) {
  const parts = [`Size: ${size}`, `Sugar: ${sugar}`, `Ice: ${ice}`];
  const trimmed = customNote?.trim();
  if (trimmed) {
    parts.push(trimmed);
  }
  return parts.join(' • ');
}
