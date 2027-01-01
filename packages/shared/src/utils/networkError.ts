import { i18n } from '../i18n'

// A request that got no answer: the server was too slow, or it was never reached.
export type NetworkFailure = 'timeout' | 'unreachable'

// React Native doesn't set axios's code for a timeout: the word is only on the XHR, in
// `_response`. Never read `response` there, its getter gives '' once the request failed.
const nativeReason = (err: any): string => {
  try {
    return String(err?.request?._response ?? '').trim()
  } catch {
    return ''
  }
}

export const classifyNetworkError = (err: any): NetworkFailure => {
  const late = err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT' || err?.request?._timedOut || /^timeout$/i.test(nativeReason(err))
  return late && !err?.response ? 'timeout' : 'unreachable'
}

export const networkFailureMessage = (err: any): string =>
  i18n.t(classifyNetworkError(err) === 'timeout' ? 'errors.network.timeout' : 'errors.network.unreachable')
