// Local draft shapes for the program day and exercise editors. Weights stay in the user's display
// unit until submit (displayToLbs at save time).
export interface DaySetDraft {
  set_number: number
  reps: number
  weight: number
}

export interface DayExerciseDraft {
  exercise_id: number
  notes: string
  rest_seconds: number
  // Label inside this day only; links are neighbours, so the editor re-runs normaliseSupersets on every move.
  superset_group?: number | null
  sets: DaySetDraft[]
}

export interface DayDraft {
  // Existing program_days row id, round-tripped through updates so the server can
  // match edited days by identity instead of position — reordering/removing days
  // must not re-attribute logged workouts to the wrong day. Absent for new days.
  id?: number
  order_index: number
  is_rest_day: boolean
  name: string
  exercises: DayExerciseDraft[]
}
