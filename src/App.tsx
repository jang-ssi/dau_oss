import { useEffect, useMemo, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { formatCount, increment } from './lib/counter'
import { evaluateAll } from './flags/flags'
import { assignVariant, CTA_COPY, CTA_EXPERIMENT } from './experiments/ab'
import { createTracker } from './experiments/tracker'

function resolveUserId(): string {
  const fromUrl = new URLSearchParams(window.location.search).get('user')
  if (fromUrl) return fromUrl
  const saved = localStorage.getItem('dau_oss.uid')
  if (saved) return saved
  const id = `anon-${Math.random().toString(36).slice(2, 10)}`
  localStorage.setItem('dau_oss.uid', id)
  return id
}

function App() {
  const [count, setCount] = useState(0)
  const userId = useMemo(resolveUserId, [])
  const flags = useMemo(
    () => evaluateAll({ userId, appEnv: import.meta.env.VITE_APP_ENV ?? import.meta.env.MODE, env: import.meta.env }),
    [userId],
  )
  const variant = assignVariant(CTA_EXPERIMENT, userId)
  const tracker = useMemo(
    () => createTracker(localStorage, (e) => console.info('[experiment]', JSON.stringify(e))),
    [],
  )
  useEffect(() => {
    tracker.track('exposure', CTA_EXPERIMENT.key, variant, userId)
  }, [tracker, variant, userId])

  const onClick = () => {
    setCount(increment)
    tracker.track('click', CTA_EXPERIMENT.key, variant, userId)
  }

  return (
    <div className={flags.darkMode ? 'theme-dark' : undefined} data-variant={variant}>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className={flags.newCounterUI ? 'counter counter-new' : 'counter'}
          data-testid="cta"
          onClick={onClick}
        >
          {CTA_COPY[variant](formatCount(count))}
        </button>
        {flags.celebration && count >= 10 && <p data-testid="celebration">🎉 10번 달성!</p>}
        {flags.statsPanel && (
          <aside data-testid="flag-panel" style={{ fontSize: 12, textAlign: 'left' }}>
            <strong>user</strong> {userId} · <strong>variant</strong> {variant}
            <ul>
              {Object.entries(flags).map(([k, v]) => (
                <li key={k}>
                  {k}: {v ? 'ON' : 'OFF'}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>
    </div>
  )
}

export default App
