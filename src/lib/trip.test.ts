import assert from 'node:assert/strict'
import { seed } from '../server/seed'
import { BASE, DAYS, FOREIGN, PEOPLE, trip } from './trip-config'
import { settlement, toBase } from './trip'
import { buildStats, STAT_CATS } from './expense-stats'
import { bucket, setVote, votesOf } from './food'
import { verifyAccess } from '../../worker/access.js'
import type { SectionData } from './types'

const [a, b] = PEOPLE
const ex: SectionData['expenses'] = {
  rate: '900',
  items: [
    { id: '1', item: '점심', currency: BASE, amount: 2000, rate: '', payer: a, split: 'both' },
    { id: '2', item: '카페', currency: FOREIGN, amount: 100, rate: '', payer: b, split: a },
    { id: '3', item: '열차', currency: FOREIGN, amount: 100, rate: '800', payer: b, split: b },
  ],
}
const result = settlement(ex, 750)
assert.equal(result.total, 3700)
assert.equal(result.from, b)
assert.equal(result.to, a)
assert.equal(result.amt, 100)
assert.deepEqual(result.owe, { [a]: 1900, [b]: 1800 })
assert.deepEqual(buildStats(ex).bear, result.owe)
assert.equal(toBase(ex.items[1], { ...ex, rate: '' }, 850), 850)
assert.equal(settlement({ ...ex, rate: '' }).missing, 1)
assert.equal(seed.expenses.rate, String(trip.defaultRate))
assert.ok(seed.schedule.items.every(item => DAYS.some(day => day.date === item.date)))
assert.ok(seed.expenses.items.every(e => PEOPLE.includes(e.payer)))
const sample = buildStats(seed.expenses)
assert.deepEqual(sample.bear, settlement(seed.expenses).owe)
assert.ok(sample.days.every(d => d.day === '여행 전' || DAYS.some(day => day.label === d.day)))
const categories = buildStats({ rate: '', items: STAT_CATS.map(item => ({ ...ex.items[0], item })) })
assert.deepEqual(new Set(categories.cats.map(c => c.cat)), new Set(STAT_CATS))

const votes: SectionData['restaurants'] = { items: [], custom: [] }
for (const p of PEOPLE) setVote(votes, 'sample', p, 'yes')
assert.equal(bucket(votesOf(votes, 'sample')), 'match')
setVote(votes, 'sample', a, undefined)
assert.equal(bucket(votesOf(votes, 'sample')), 'one')

const request = new Request('https://example.com/')
assert.equal((await verifyAccess(request, {})).enforced, false)
const env = { ACCESS_TEAM_DOMAIN: 'https://example.cloudflareaccess.com', ACCESS_AUD: 'sample', ALLOWED_EMAILS: 'friend@example.com' }
assert.equal((await verifyAccess(request, env)).ok, false)
console.log('trip tests ok')
