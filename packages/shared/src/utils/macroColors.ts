// One shade per macro, used wherever protein, carbs and fat are charted or badged. Hex rather than
// theme tokens because these go to drawing APIs (SVG, canvas) that can't read a CSS class. Each is
// always next to its name, so the shade only tells them apart.
export const MACRO_COLORS = {
  light: { protein: '#000000', carbs: '#6b6b6b', fat: '#a3a3a3' },
  dark: { protein: '#ffffff', carbs: '#9a9a9a', fat: '#5c5c5c' },
} as const
