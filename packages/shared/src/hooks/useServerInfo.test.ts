import { registrationOpen } from './useServerInfo'

// Only an explicit false may tell people that they cannot join.
describe('registrationOpen', () => {
  it('is open when the server says so', () => {
    expect(registrationOpen({ name: 'liftjack', version: '1.0.0', registration_open: true })).toBe(true)
  })

  it('is closed only on an explicit false', () => {
    expect(registrationOpen({ name: 'liftjack', version: '1.0.0', registration_open: false })).toBe(false)
  })

  it('is open when the field is absent', () => {
    expect(registrationOpen({ name: 'liftjack', version: '0.1.0' })).toBe(true)
  })

  it('is open while the probe is still in flight or the server is unreachable', () => {
    expect(registrationOpen(null)).toBe(true)
    expect(registrationOpen(undefined)).toBe(true)
  })
})
