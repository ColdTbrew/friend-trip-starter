import { useEffect, useState } from 'react'
import { PEOPLE, type Person } from './types'

const VOTER_KEY = 'friend-trip-voter'

export function useVoter() {
  const [voter, setVoter] = useState<Person | null>(null)
  useEffect(() => {
    const saved = localStorage.getItem(VOTER_KEY)
    setVoter(PEOPLE.find(name => name === saved) ?? null)
  }, [])
  function pick(person: Person) {
    localStorage.setItem(VOTER_KEY, person)
    setVoter(person)
  }
  return { voter, pick }
}
