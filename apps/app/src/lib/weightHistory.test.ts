import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'
import type { WeightLog } from '@liftjack/shared'
import { client } from './liftjack'
import { weightHistory } from './weightHistory'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)
afterEach(() => { jest.restoreAllMocks() })

const logs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: n - i }) as WeightLog)

it('reads every page of a long history', async () => {
  const all = logs(2300)
  const list = jest.spyOn(client.weightAPI, 'list').mockImplementation(async (p) => all.slice(p!.offset, p!.offset! + p!.limit!))
  expect(await weightHistory()).toEqual(all)
  expect(list.mock.calls.map(([p]) => p!.offset)).toEqual([0, 1000, 2000])
})

it('asks once for a period that fits one page', async () => {
  const list = jest.spyOn(client.weightAPI, 'list').mockResolvedValue(logs(3))
  expect(await weightHistory('2026-12-01')).toHaveLength(3)
  expect(list).toHaveBeenCalledTimes(1)
  expect(list).toHaveBeenCalledWith({ limit: 1000, offset: 0, from: '2026-12-01' })
})

it('ends on a server that gives the same page again', async () => {
  const list = jest.spyOn(client.weightAPI, 'list').mockResolvedValue(logs(1000))
  expect(await weightHistory()).toHaveLength(1000)
  expect(list).toHaveBeenCalledTimes(2)
})
