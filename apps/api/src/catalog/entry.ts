/** One exercise as written in this folder. All of it was written for this app: no outside catalog is copied here. */
export type Entry = {
  /** Permanent: history, starter plans and the importer find the exercise by it. */
  slug: string
  name: string
  muscle: string
  also?: string[]
  /** 'strength' when left out. */
  category?: string
  /** 'weight_reps' when left out. */
  tracking?: string
  steps: string[]
  es: { name: string; steps: string[] }
}

export type CatalogExercise = {
  slug: string
  name: string
  muscle_group: string
  secondary_muscles: string[]
  category: string
  equipment: string
  tracking_type: string
  instructions: string[]
  es: { name: string; instructions: string[] }
}

/** The entries of one kind of equipment as catalog rows. */
export const withEquipment = (equipment: string, entries: Entry[]): CatalogExercise[] =>
  entries.map((e) => ({
    slug: e.slug,
    name: e.name,
    muscle_group: e.muscle,
    secondary_muscles: e.also ?? [],
    category: e.category ?? 'strength',
    equipment,
    tracking_type: e.tracking ?? 'weight_reps',
    instructions: e.steps,
    es: { name: e.es.name, instructions: e.es.steps },
  }))
