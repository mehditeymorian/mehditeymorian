import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Atlas } from '../sections/Atlas'
import { Cutaway } from '../sections/Cutaway'
import CV from './CV'
import layers from '../content/atlas.json'

afterEach(() => {
  vi.useRealTimers()
})

describe('project demos', () => {
  it('exposes all 40 areas under their own layer and changes the deep links', () => {
    render(<Atlas />)
    expect(layers.flatMap((l) => l.areas)).toHaveLength(40)
    expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute(
      'href',
      'https://mehditeymorian.github.io/system-design-atlas/#security',
    )
    for (const layer of layers) {
      const button = screen.getByRole('button', { name: layer.name })
      fireEvent.click(button)
      expect(button).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByText(layer.question)).toBeVisible()
      for (const area of layer.areas) expect(screen.getByRole('link', { name: area })).toBeVisible()
    }
    expect(screen.queryByText('Security')).toBeNull()
  })
  it('keeps the replica stale while paused and catches up in order', () => {
    vi.useFakeTimers()
    render(<Cutaway />)
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
    click('Write v2')
    click('Pause replication')
    click('Write v3')
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByText('2 writes behind')).toBeVisible()
    expect(within(screen.getByText('Replica').parentElement!).getByText('v1')).toBeVisible()
    click('Resume replication')
    act(() => vi.advanceTimersByTime(950))
    expect(screen.getByText('1 write behind')).toBeVisible()
    act(() => vi.advanceTimersByTime(950))
    expect(screen.getAllByText('v3')).toHaveLength(2)
    expect(screen.getByText('Synced')).toBeVisible()
  })
})
it('keeps experience and education in the CV with a home link', () => {
  render(
    <MemoryRouter>
      <CV />
    </MemoryRouter>,
  )
  expect(screen.getByRole('link', { name: /Back home/ })).toHaveAttribute('href', '/')
  expect(screen.getByRole('heading', { name: 'Experience' })).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Education' })).toBeVisible()
  expect(screen.queryByText(/stack/i)).toBeNull()
})
