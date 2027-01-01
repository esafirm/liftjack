import { useSettingsStore } from './liftjack'

// The sections a person can turn off in Settings. Off takes their tab, cards, links and quick
// actions away; the data stays and the pages still open by URL.
export function useSections() {
  const hideWeight = useSettingsStore((s) => s.settings.hide_weight === true)
  const hideFood = useSettingsStore((s) => s.settings.hide_food === true)
  return { weight: !hideWeight, food: !hideFood }
}
