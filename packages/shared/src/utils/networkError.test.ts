import { classifyNetworkError, networkFailureMessage } from './networkError'
import { i18n } from '../i18n'
import en from '../i18n/locales/en.json'
import es from '../i18n/locales/es.json'

afterEach(async () => { await i18n.changeLanguage('en') })

describe('classifyNetworkError', () => {
  it.each([
    ['the axios code', { code: 'ECONNABORTED', message: 'timeout of 8000ms exceeded' }],
    ['the flag on the XHR', { code: 'ERR_NETWORK', request: { _timedOut: true } }],
    ['the native word on the XHR', { request: { _response: 'timeout' } }],
  ])('reads a timeout from %s', (_from, err) => {
    expect(classifyNetworkError(err)).toBe('timeout')
  })

  it.each([
    ['a network error', { message: 'Network Error', code: 'ERR_NETWORK' }],
    ['a refused connection', { request: { _response: 'Could not connect to the server.' } }],
    ['nothing at all', undefined],
  ])('calls %s unreachable', (_what, err) => {
    expect(classifyNetworkError(err)).toBe('unreachable')
  })
})

it('words each in the language on screen', async () => {
  expect(networkFailureMessage({ code: 'ECONNABORTED' })).toBe(en.errors.network.timeout)
  expect(networkFailureMessage({})).toBe(en.errors.network.unreachable)
  await i18n.changeLanguage('es')
  expect(networkFailureMessage({ code: 'ECONNABORTED' })).toBe(es.errors.network.timeout)
  expect(networkFailureMessage({})).toBe(es.errors.network.unreachable)
})
