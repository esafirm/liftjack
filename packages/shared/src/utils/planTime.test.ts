import { planMinutes } from './planTime'

const ex = (sets: number, rest_seconds?: number) => ({ sets: Array.from({ length: sets }, () => ({})), rest_seconds }) as never

describe('planMinutes', () => {
  it('adds up sets, their rests and the changes between exercises, to the nearest 5', () => {
    // 5 x (90 + 4 x 130) = 3050 s
    expect(planMinutes({ exercises: Array.from({ length: 5 }, () => ex(4)) })).toBe(50)
    expect(planMinutes({ exercises: [ex(5, 180), ex(3)] }, 60)).toBe(25)
  })
  it('is 0 for an empty day and never rounds a short one down to nothing', () => {
    expect(planMinutes({ exercises: [] })).toBe(0)
    expect(planMinutes({ exercises: [ex(1, 0)] })).toBe(5)
  })
})
