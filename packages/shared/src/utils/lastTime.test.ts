import { isSetEmpty, lastTimeBySet } from './lastTime'
import { blankSessionSet } from '../stores/workoutSession'

const last = [{ weight: 100, reps: 8 }, { weight: 105, reps: 6 }]

describe('lastTimeBySet', () => {
  it('pairs working sets in order and leaves warm-ups out', () => {
    expect(lastTimeBySet([{ is_warmup: true }, {}, {}, {}], last, 'weight_reps')).toEqual([undefined, last[0], last[1], undefined])
  })
  it('has nothing for an exercise never done', () => {
    expect(lastTimeBySet([{}, {}], undefined, 'weight_reps')).toEqual([undefined, undefined])
    expect(lastTimeBySet([{}], [], 'weight_reps')).toEqual([undefined])
  })
  it('only fills what the exercise asks for', () => {
    expect(lastTimeBySet([{}], last, 'reps')).toEqual([{ weight: 0, reps: 8 }])
    expect(lastTimeBySet([{}], last, 'time')).toEqual([undefined])
  })
})

describe('isSetEmpty', () => {
  const blank = blankSessionSet(1)
  it('is true for a blank set and for one holding only the plan\'s reps', () => {
    expect(isSetEmpty(blank)).toBe(true)
    expect(isSetEmpty({ ...blank, target_reps: 8, actual_reps: 8 })).toBe(true)
  })
  it('is false once something was typed, planned as a weight, or ticked', () => {
    expect(isSetEmpty({ ...blank, target_reps: 8, actual_reps: 9 })).toBe(false)
    expect(isSetEmpty({ ...blank, actual_reps: 5 })).toBe(false)
    expect(isSetEmpty({ ...blank, actual_weight: 50 })).toBe(false)
    expect(isSetEmpty({ ...blank, completed: true })).toBe(false)
  })
})
