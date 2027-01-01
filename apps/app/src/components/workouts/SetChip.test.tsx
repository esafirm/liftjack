import { render, screen } from '@testing-library/react-native'
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { i18n, type Set as WorkoutSet } from '@liftjack/shared'
import { SetChip } from './SetChip'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)

const set = (over: Partial<WorkoutSet>) => ({ id: 1, set_number: 1, reps: 0, weight: 0, ...over }) as WorkoutSet

beforeEach(async () => { await i18n.changeLanguage('en') })

describe('SetChip', () => {
  it('SetChip shows a run as distance and time', async () => {
    await render(<SetChip set={set({ distance: 5000, duration: 1500 })} isBest={false} unit="kg" />)
    expect(screen.getByText('5 km, 25:00')).toBeTruthy()
  })

  it('SetChip shows a lifted set and bodyweight reps', async () => {
    await render(<SetChip set={set({ reps: 8, weight: 100 })} isBest={false} unit="lb" />)
    expect(screen.getByText('100 lb × 8')).toBeTruthy()
    await render(<SetChip set={set({ reps: 12 })} isBest={false} unit="lb" />)
    expect(screen.getByText(/^BW × 12$/)).toBeTruthy()
  })

  it('SetChip marks a warm-up and never highlights it', async () => {
    await render(<SetChip set={set({ reps: 10, weight: 40, is_warmup: true })} isBest unit="lb" />)
    expect(screen.getByText('W')).toBeTruthy()
    expect(screen.getByLabelText('Warm-up set, 40 lb × 10')).toBeTruthy()
    expect(screen.getByText('40 lb × 10').props.className).not.toContain('font-sans-semibold')
  })

  it('SetChip highlights a best working set', async () => {
    await render(<SetChip set={set({ reps: 5, weight: 100 })} isBest unit="kg" />)
    expect(screen.getByText('45.4 kg × 5').props.className).toContain('font-sans-semibold')
    expect(screen.queryByText('W')).toBeNull()
  })

  it('SetChip writes a timed set by its time', async () => {
    await render(<SetChip set={set({ duration: 90 })} isBest={false} unit="lb" />)
    expect(screen.getByText('1:30')).toBeTruthy()
  })

  it('SetChip shows RPE beside the set and says it aloud', async () => {
    await render(<SetChip set={set({ reps: 8, weight: 185, rpe: 8.5 })} isBest={false} unit="lb" />)
    expect(screen.getByText('185 lb × 8')).toBeTruthy()
    expect(screen.getByText('RPE 8.5')).toBeTruthy()
    expect(screen.getByLabelText('185 lb × 8, RPE 8.5')).toBeTruthy()
  })

  it('SetChip shows no RPE when unset or 0', async () => {
    await render(<SetChip set={set({ reps: 8, weight: 185, rpe: 0 })} isBest={false} unit="lb" />)
    expect(screen.queryByText(/RPE/)).toBeNull()
  })
})
