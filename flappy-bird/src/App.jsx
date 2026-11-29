import { useEffect, useRef, useState } from 'react'
import './App.css'

const GAME_WIDTH = 420
const GAME_HEIGHT = 620
const GROUND_HEIGHT = 64
const GROUND_TOP = GAME_HEIGHT - GROUND_HEIGHT
const BIRD_X = 126
const BIRD_RADIUS = 15
const PIPE_WIDTH = 72
const PIPE_GAP = 166

function makePipe(x) {
  const minTop = 82
  const maxTop = GROUND_TOP - PIPE_GAP - 78

  return {
    x,
    gapTop: minTop + Math.random() * (maxTop - minTop),
    passed: false,
  }
}

function App() {
  const canvasRef = useRef(null)
  const gameRef = useRef({
    mode: 'ready',
    birdY: 278,
    velocity: 0,
    pipes: [],
    score: 0,
    groundOffset: 0,
    clock: 0,
  })
  const [mode, setMode] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => {
    const savedBest = Number(window.localStorage.getItem('flappy-bird-best') || 0)
    return Number.isFinite(savedBest) ? savedBest : 0
  })
  const bestRef = useRef(best)

  useEffect(() => {
    window.localStorage.setItem('flappy-bird-best', String(best))
    bestRef.current = best
  }, [best])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const game = gameRef.current
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let frameId
    let lastFrameTime = 0
    let viewScale = 1

    function resizeCanvas() {
      const pixelRatio = window.devicePixelRatio || 1
      const displayWidth = canvas.clientWidth
      const displayHeight = displayWidth * (GAME_HEIGHT / GAME_WIDTH)

      viewScale = displayWidth / GAME_WIDTH
      canvas.width = Math.round(displayWidth * pixelRatio)
      canvas.height = Math.round(displayHeight * pixelRatio)
      context.setTransform(
        viewScale * pixelRatio,
        0,
        0,
        viewScale * pixelRatio,
        0,
        0,
      )
    }

    function startGame() {
      game.mode = 'playing'
      game.birdY = 278
      game.velocity = 0
      game.pipes = [makePipe(GAME_WIDTH + 36)]
      game.score = 0
      game.groundOffset = 0
      game.clock = 0
      setScore(0)
      setMode('playing')
    }

    function flap() {
      if (game.mode === 'ready' || game.mode === 'over') {
        startGame()
      }

      if (game.mode === 'paused') {
        game.mode = 'playing'
        setMode('playing')
      }

      if (game.mode === 'playing') {
        game.velocity = -430
      }
    }

    function togglePause() {
      if (game.mode === 'playing') {
        game.mode = 'paused'
        setMode('paused')
      } else if (game.mode === 'paused') {
        game.mode = 'playing'
        setMode('playing')
      }
    }

    function finishGame() {
      game.mode = 'over'
      setMode('over')
      if (game.score > bestRef.current) {
        setBest(game.score)
      }
    }

    function circleHitsRectangle(cx, cy, radius, x, y, width, height) {
      const nearestX = Math.max(x, Math.min(cx, x + width))
      const nearestY = Math.max(y, Math.min(cy, y + height))
      const dx = cx - nearestX
      const dy = cy - nearestY

      return dx * dx + dy * dy < radius * radius
    }

    function drawCloud(x, y, size) {
      context.fillStyle = 'rgba(255, 255, 240, 0.78)'
      context.beginPath()
      context.arc(x, y, size * 0.48, Math.PI, 0)
      context.arc(x + size * 0.52, y - size * 0.24, size * 0.62, Math.PI, 0)
      context.arc(x + size * 1.12, y, size * 0.42, Math.PI, 0)
      context.lineTo(x + size * 1.52, y + size * 0.3)
      context.lineTo(x - size * 0.02, y + size * 0.3)
      context.closePath()
      context.fill()
    }

    function drawPipe(pipe) {
      const gapBottom = pipe.gapTop + PIPE_GAP
      const capHeight = 24
      const capOverhang = 8

      context.fillStyle = '#28796e'
      context.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.gapTop)
      context.fillRect(
        pipe.x,
        gapBottom,
        PIPE_WIDTH,
        GROUND_TOP - gapBottom,
      )

      context.fillStyle = '#1c5f58'
      context.fillRect(pipe.x + PIPE_WIDTH - 12, 0, 12, pipe.gapTop)
      context.fillRect(
        pipe.x + PIPE_WIDTH - 12,
        gapBottom,
        12,
        GROUND_TOP - gapBottom,
      )

      context.fillStyle = '#399384'
      context.fillRect(pipe.x + 12, 0, 7, pipe.gapTop)
      context.fillRect(
        pipe.x + 12,
        gapBottom,
        7,
        GROUND_TOP - gapBottom,
      )

      context.fillStyle = '#28796e'
      context.fillRect(
        pipe.x - capOverhang,
        pipe.gapTop - capHeight,
        PIPE_WIDTH + capOverhang * 2,
        capHeight,
      )
      context.fillRect(
        pipe.x - capOverhang,
        gapBottom,
        PIPE_WIDTH + capOverhang * 2,
        capHeight,
      )
      context.fillStyle = '#399384'
      context.fillRect(
        pipe.x + 8,
        pipe.gapTop - capHeight + 5,
        PIPE_WIDTH - 16,
        5,
      )
      context.fillRect(
        pipe.x + 8,
        gapBottom + 5,
        PIPE_WIDTH - 16,
        5,
      )
    }

    function drawBird() {
      const tilt = Math.max(-0.45, Math.min(0.8, game.velocity / 700))
      const wingBeat = game.mode === 'playing'
        ? Math.sin(game.clock * 16) * 0.22
        : Math.sin(game.clock * 3) * 0.12

      context.save()
      context.translate(BIRD_X, game.birdY)
      context.rotate(tilt)

      context.fillStyle = 'rgba(27, 55, 59, 0.15)'
      context.beginPath()
      context.ellipse(1, 16, 16, 5, 0, 0, Math.PI * 2)
      context.fill()

      context.fillStyle = '#e7a62f'
      context.beginPath()
      context.ellipse(-5, 3, 10, 7, -0.3 + wingBeat, 0, Math.PI * 2)
      context.fill()

      context.fillStyle = '#f8c64e'
      context.beginPath()
      context.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2)
      context.fill()

      context.fillStyle = '#f27855'
      context.beginPath()
      context.moveTo(12, -1)
      context.lineTo(27, 3)
      context.lineTo(12, 7)
      context.closePath()
      context.fill()

      context.fillStyle = '#fffdf1'
      context.beginPath()
      context.arc(7, -6, 5, 0, Math.PI * 2)
      context.fill()
      context.fillStyle = '#183d45'
      context.beginPath()
      context.arc(9, -6, 2, 0, Math.PI * 2)
      context.fill()
      context.restore()
    }

    function drawScene() {
      context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT)

      const sky = context.createLinearGradient(0, 0, 0, GROUND_TOP)
      sky.addColorStop(0, '#b8e4ed')
      sky.addColorStop(1, '#e3f2d9')
      context.fillStyle = sky
      context.fillRect(0, 0, GAME_WIDTH, GROUND_TOP)

      context.fillStyle = '#ffe08b'
      context.beginPath()
      context.arc(326, 104, 35, 0, Math.PI * 2)
      context.fill()
      drawCloud(38, 135, 35)
      drawCloud(270, 218, 26)

      context.fillStyle = '#acd9c3'
      context.beginPath()
      context.moveTo(0, 408)
      context.quadraticCurveTo(95, 348, 182, 414)
      context.quadraticCurveTo(282, 470, GAME_WIDTH, 382)
      context.lineTo(GAME_WIDTH, GROUND_TOP)
      context.lineTo(0, GROUND_TOP)
      context.closePath()
      context.fill()

      context.fillStyle = '#85c5a9'
      context.beginPath()
      context.moveTo(0, 470)
      context.quadraticCurveTo(110, 415, 210, 470)
      context.quadraticCurveTo(315, 520, GAME_WIDTH, 440)
      context.lineTo(GAME_WIDTH, GROUND_TOP)
      context.lineTo(0, GROUND_TOP)
      context.closePath()
      context.fill()

      game.pipes.forEach(drawPipe)
      drawBird()

      context.fillStyle = '#f4c968'
      context.fillRect(0, GROUND_TOP, GAME_WIDTH, GROUND_HEIGHT)
      context.fillStyle = '#e5ad4e'
      context.fillRect(0, GROUND_TOP, GAME_WIDTH, 8)

      context.save()
      context.beginPath()
      context.rect(0, GROUND_TOP + 8, GAME_WIDTH, GROUND_HEIGHT - 8)
      context.clip()
      context.translate(-game.groundOffset, 0)
      context.strokeStyle = 'rgba(137, 90, 43, 0.22)'
      context.lineWidth = 2
      for (let x = -24; x < GAME_WIDTH + 48; x += 32) {
        context.beginPath()
        context.moveTo(x, GROUND_TOP + 12)
        context.lineTo(x + 24, GAME_HEIGHT)
        context.stroke()
      }
      context.restore()
    }

    function updateGame(delta) {
      if (game.mode !== 'playing') {
        if (game.mode === 'ready') {
          game.clock += delta
          game.birdY = prefersReducedMotion
            ? 278
            : 278 + Math.sin(game.clock * 3) * 7
        }
        return
      }

      game.clock += delta
      game.velocity += 1500 * delta
      game.birdY += game.velocity * delta
      game.groundOffset = (game.groundOffset + 140 * delta) % 32

      for (const pipe of game.pipes) {
        pipe.x -= 155 * delta
        const gapBottom = pipe.gapTop + PIPE_GAP

        if (!pipe.passed && pipe.x + PIPE_WIDTH < BIRD_X) {
          pipe.passed = true
          game.score += 1
          setScore(game.score)
          if (game.score > bestRef.current) {
            setBest(game.score)
          }
        }

        const hitsTopPipe = circleHitsRectangle(
          BIRD_X,
          game.birdY,
          BIRD_RADIUS,
          pipe.x,
          0,
          PIPE_WIDTH,
          pipe.gapTop,
        )
        const hitsBottomPipe = circleHitsRectangle(
          BIRD_X,
          game.birdY,
          BIRD_RADIUS,
          pipe.x,
          gapBottom,
          PIPE_WIDTH,
          GROUND_TOP - gapBottom,
        )

        if (hitsTopPipe || hitsBottomPipe) {
          finishGame()
          return
        }
      }

      game.pipes = game.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -16)
      const lastPipe = game.pipes[game.pipes.length - 1]
      if (!lastPipe || lastPipe.x < GAME_WIDTH - 220) {
        game.pipes.push(makePipe(GAME_WIDTH + 24))
      }

      if (
        game.birdY - BIRD_RADIUS < 0 ||
        game.birdY + BIRD_RADIUS > GROUND_TOP
      ) {
        finishGame()
      }
    }

    function animate(time) {
      const delta = lastFrameTime
        ? Math.min((time - lastFrameTime) / 1000, 0.032)
        : 0
      lastFrameTime = time
      updateGame(delta)
      drawScene()
      frameId = window.requestAnimationFrame(animate)
    }

    function handleKeyDown(event) {
      if (event.code === 'Space' || event.code === 'ArrowUp') {
        if (event.target instanceof HTMLElement &&
          event.target.closest('button, a, input, textarea, select')) {
          return
        }
        event.preventDefault()
        flap()
      } else if (event.code === 'KeyP' && !event.repeat) {
        togglePause()
      }
    }

    function handlePointerDown() {
      flap()
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    window.addEventListener('keydown', handleKeyDown)
    canvas.addEventListener('pointerdown', handlePointerDown)
    frameId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('keydown', handleKeyDown)
      canvas.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [])

  function handleStart() {
    const game = gameRef.current

    if (game.mode === 'paused') {
      game.mode = 'playing'
      setMode('playing')
      canvasRef.current?.focus()
      return
    }

    game.mode = 'playing'
    game.birdY = 278
    game.velocity = 0
    game.pipes = [makePipe(GAME_WIDTH + 36)]
    game.score = 0
    game.groundOffset = 0
    game.clock = 0
    setScore(0)
    setMode('playing')
    canvasRef.current?.focus()
  }

  function handlePause() {
    const game = gameRef.current
    game.mode = game.mode === 'playing' ? 'paused' : 'playing'
    setMode(game.mode)
  }

  const overlayTitle = mode === 'ready'
    ? 'Ready to fly?'
    : mode === 'paused'
      ? 'Taking a breather'
      : 'That’s a wrap'
  const overlayCopy = mode === 'ready'
    ? 'Tap the sky or press Space to flap.'
    : mode === 'paused'
      ? 'Your bird is waiting right here.'
      : `You flew past ${score} ${score === 1 ? 'pipe' : 'pipes'}. Fancy another go?`
  const overlayButton = mode === 'ready'
    ? 'Start flying'
    : mode === 'paused'
      ? 'Keep flying'
      : 'Fly again'

  return (
    <div className="game-app">
      <header className="site-header">
        <div className="wordmark" aria-label="Little Bird, Big Sky">
          <span className="wordmark-bird" aria-hidden="true">✦</span>
          <span>little bird <span className="wordmark-comma">,</span> big sky</span>
        </div>
        <span className="header-note">A small game of big skies</span>
      </header>

      <main className="game-layout">
        <section className="game-column" aria-labelledby="game-title">
          <div className="game-intro">
            <div>
              <p className="eyebrow">Take a little flight</p>
              <h1 id="game-title">Keep on flapping.</h1>
              <p className="intro-copy">
                One bird, a wide-open sky, and just one more pipe.
              </p>
            </div>
            <div className="flight-score" aria-live="polite">
              <span>This flight</span>
              <strong>{score}</strong>
            </div>
          </div>

          <div className="game-frame">
            <canvas
              ref={canvasRef}
              className="game-canvas"
              width={GAME_WIDTH}
              height={GAME_HEIGHT}
              role="img"
              tabIndex={0}
              aria-label="Flappy Bird playfield. Click or press Space or the Up Arrow to flap."
            />
            {mode !== 'playing' && (
              <div className={`game-overlay game-overlay-${mode}`}>
                <div className="overlay-card">
                  <span className="overlay-bird" aria-hidden="true">✦</span>
                  <h2>{overlayTitle}</h2>
                  <p>{overlayCopy}</p>
                  <button type="button" className="start-button" onClick={handleStart}>
                    {overlayButton}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="under-game">
            <span className="ground-mark" aria-hidden="true"></span>
            <p>Every gap is a fresh start.</p>
            {mode === 'playing' && (
              <button type="button" className="pause-button" onClick={handlePause}>
                Pause <span aria-hidden="true">(P)</span>
              </button>
            )}
          </div>
        </section>

        <aside className="flight-notes" aria-label="Flight details and controls">
          <section className="best-flight">
            <span className="note-icon note-icon-sun" aria-hidden="true">✳</span>
            <p className="eyebrow">Your best flight</p>
            <p className="best-score">{best}</p>
            <p className="best-caption">
              {best === 1 ? 'pipe cleared' : 'pipes cleared'}
            </p>
          </section>

          <section className="controls-note">
            <h2>How to fly</h2>
            <p>Give the bird a little lift to sail through each gap.</p>
            <ul>
              <li><kbd>Space</kbd><span>Flap your wings</span></li>
              <li><kbd>↑</kbd><span>Flap your wings</span></li>
              <li><span className="tap-icon" aria-hidden="true">↗</span><span>Tap or click the sky</span></li>
            </ul>
          </section>

          <p className="side-note">
            The ground is lovely, but try not to meet it.
          </p>
        </aside>
      </main>

      <footer className="site-footer">
        <span>Made for daydreamers and determined flappers.</span>
        <span className="footer-sun" aria-hidden="true">☼</span>
      </footer>
    </div>
  )
}

export default App
