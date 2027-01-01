// How the body figures are drawn, in one place: the exercise page's diagram and the muscle picker
// must agree on which colour means "main" and which "also works".
// [also works, main], the order react-native-body-highlighter reads intensities in.
const COLORS = { light: ['#8c8c8c', '#000000'], dark: ['#8c8c8c', '#ffffff'] }
export const bodyColors = (isDark: boolean): string[] => COLORS[isDark ? 'dark' : 'light']
export const bodyFill = (isDark: boolean) => (isDark ? '#2b2b2b' : '#dedede')

// The library paints the head a light grey of its own, which reads as a muscle worked.
export const quietHead = (isDark: boolean) => ({ slug: 'head' as const, color: bodyFill(isDark) })
