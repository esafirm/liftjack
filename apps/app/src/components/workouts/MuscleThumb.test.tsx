import { render, screen } from '@testing-library/react-native'
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import { muscleToBodySlugs } from '../../utils/exerciseUtils'
import { useThemeStore } from '../../lib/liftjack'
import { MuscleThumb, muscleFigure } from './MuscleThumb'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)

const MUSCLES = ['abdominals', 'abductors', 'adductors', 'biceps', 'calves', 'chest', 'forearms', 'glutes', 'hamstrings', 'lats',
  'lower-back', 'middle-back', 'neck', 'quadriceps', 'shoulders', 'traps', 'triceps']
const paths = () => screen.container.queryAll((n) => n.type === 'RNSVGPath')

describe('muscleFigure', () => {
  it.each(MUSCLES)('draws %s on the side it is seen on', (muscle) => {
    const figure = muscleFigure({ muscle_group: muscle })!
    expect(muscleToBodySlugs(muscle)).not.toEqual([])
    expect(figure.primary).not.toBe('')
    expect(figure.rest).not.toBe('')
    expect(figure.secondary).toBe('')
  })

  it('turns the body round for what is behind', () => {
    expect(muscleFigure({ muscle_group: 'chest' })!.side).toBe('front')
    expect(muscleFigure({ muscle_group: 'glutes' })!.side).toBe('back')
  })

  it('keeps a muscle that is primary and secondary as primary', () => {
    const alone = muscleFigure({ muscle_group: 'lats' })!
    expect(muscleFigure({ muscle_group: 'lats', secondary_muscles: ['middle-back'] })).toEqual(alone)
  })

  it('is one object for the same muscles, so a list draws it once', () => {
    const a = muscleFigure({ muscle_group: 'chest', secondary_muscles: ['triceps'] })
    expect(muscleFigure({ muscle_group: 'chest', secondary_muscles: ['triceps'] })).toBe(a)
  })

  it('is nothing for a muscle the body has no part for', () => {
    expect(muscleFigure({ muscle_group: '' })).toBeNull()
  })
})

describe('MuscleThumb', () => {
  it.each(['dark', 'light'] as const)('sets the three tones apart in %s', async (mode) => {
    useThemeStore.setState({ mode })
    await render(<MuscleThumb figure={muscleFigure({ muscle_group: 'chest', secondary_muscles: ['triceps'] })!} />)
    const [rest, secondary, primary] = paths().map((p) => p.props)
    expect(paths()).toHaveLength(3)
    expect(secondary.fill).toEqual(primary.fill)
    expect(secondary.fillOpacity).toBeLessThan(primary.fillOpacity ?? 1)
    expect(rest.fill).not.toEqual(primary.fill)
  })

  it('is hidden from a screen reader, as the row names the exercise', async () => {
    await render(<MuscleThumb figure={muscleFigure({ muscle_group: 'calves' })!} />)
    expect(screen.queryByTestId('muscle-thumb-back')).toBeNull()
    expect(screen.getByTestId('muscle-thumb-back', { includeHiddenElements: true })).toBeTruthy()
  })
})
