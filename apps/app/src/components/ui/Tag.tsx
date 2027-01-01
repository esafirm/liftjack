import { AppText } from './Typography'

// A short fact about a row ("Exact", "Similar name").
export function Tag({ label }: { label: string }) {
  return <AppText variant="caption" color="muted" numberOfLines={1}>{label}</AppText>
}
