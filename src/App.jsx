import { useState, useEffect, useCallback, useRef } from 'react'
import { initGrid, addRandomTile, move, canMove, hasWon } from './gameLogic'

const TILE_COLORS = {
  0: '#cdc1b4',
  2: '#eee4da',
  4: '#ede0c8',
  8: '#f2b179',
  16: '#f59563',
  32: '#f67c5f',
  64: '#f65e3b',
  128: '#edcf72',
  256: '#edcc61',
  512: '#edc850',
  1024: '#edc53f',
  2048: '#edc22e',
}

const TILE_TEXT_COLORS = {
  0: 'transparent',
  2: '#776e65',
  4: '#776e65',
}

function getTileColor(value) {
  return TILE_COLORS[value] || '#3c3a32'
}

function getTileTextColor(value) {
  return TILE_TEXT_COLORS[value] || '#f9f6f2'
}

function getTileFontSize(value) {
  if (value >= 1024) return '35px'
  if (value >= 128) return '40px'
  return '50px'
}

export default function App() {
  const [grid, setGrid] = useState(initGrid)
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(() => {
    return parseInt(localStorage.getItem('best2048') || '0', 10)
  })
  const [gameOver, setGameOver] = useState(false)
  const [won, setWon] = useState(false)
  const [keepPlaying, setKeepPlaying] = useState(false)
  const touchStart = useRef(null)

  const handleMove = useCallback((direction) => {
    if (gameOver) return
    if (won && !keepPlaying) return

    setGrid(prev => {
      const { grid: newGrid, score: gained, moved } = move(prev, direction)
      if (!moved) return prev

      const withNew = addRandomTile(newGrid)

      setScore(s => {
        const newScore = s + gained
        setBestScore(b => {
          const best = Math.max(b, newScore)
          localStorage.setItem('best2048', String(best))
          return best
        })
        return newScore
      })

      if (!keepPlaying && hasWon(withNew)) {
        setWon(true)
      }

      if (!canMove(withNew)) {
        setGameOver(true)
      }

      return withNew
    })
  }, [gameOver, won, keepPlaying])

  useEffect(() => {
    const handleKey = (e) => {
      const keyMap = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      }
      const dir = keyMap[e.key]
      if (dir) {
        e.preventDefault()
        handleMove(dir)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleMove])

  const handleTouchStart = (e) => {
    const touch = e.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (e) => {
    if (!touchStart.current) return
    const touch = e.changedTouches[0]
    const dx = touch.clientX - touchStart.current.x
    const dy = touch.clientY - touchStart.current.y
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)
    const minSwipe = 30

    if (Math.max(absDx, absDy) < minSwipe) return

    if (absDx > absDy) {
      handleMove(dx > 0 ? 'right' : 'left')
    } else {
      handleMove(dy > 0 ? 'down' : 'up')
    }
    touchStart.current = null
  }

  const restart = () => {
    setGrid(initGrid())
    setScore(0)
    setGameOver(false)
    setWon(false)
    setKeepPlaying(false)
  }

  const continueGame = () => {
    setKeepPlaying(true)
    setWon(false)
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>2048</h1>
        <div style={styles.scores}>
          <div style={styles.scoreBox}>
            <div style={styles.scoreLabel}>SCORE</div>
            <div style={styles.scoreValue}>{score}</div>
          </div>
          <div style={styles.scoreBox}>
            <div style={styles.scoreLabel}>BEST</div>
            <div style={styles.scoreValue}>{bestScore}</div>
          </div>
        </div>
      </div>

      <button onClick={restart} style={styles.newGameBtn}>New Game</button>

      <div
        style={styles.board}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {grid.map((row, r) =>
          row.map((value, c) => (
            <div
              key={`${r}-${c}`}
              style={{
                ...styles.tile,
                backgroundColor: getTileColor(value),
                color: getTileTextColor(value),
                fontSize: getTileFontSize(value),
              }}
            >
              {value !== 0 ? value : ''}
            </div>
          ))
        )}

        {gameOver && (
          <div style={styles.overlay}>
            <div style={styles.overlayText}>Game Over!</div>
            <button onClick={restart} style={styles.overlayBtn}>Try Again</button>
          </div>
        )}

        {won && !keepPlaying && (
          <div style={{ ...styles.overlay, backgroundColor: 'rgba(237, 194, 46, 0.5)' }}>
            <div style={styles.overlayText}>You Win!</div>
            <div style={styles.overlayButtons}>
              <button onClick={continueGame} style={styles.overlayBtn}>Keep Going</button>
              <button onClick={restart} style={styles.overlayBtn}>New Game</button>
            </div>
          </div>
        )}
      </div>

      <p style={styles.instruction}>Arrow keys to play</p>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    fontFamily: "'Arial', sans-serif",
    backgroundColor: '#faf8ef',
    minHeight: '100vh',
    padding: '20px',
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: '470px',
    marginBottom: '10px',
  },
  title: {
    fontSize: '72px',
    fontWeight: 'bold',
    color: '#776e65',
    margin: 0,
  },
  scores: {
    display: 'flex',
    gap: '8px',
  },
  scoreBox: {
    backgroundColor: '#bbada0',
    borderRadius: '6px',
    padding: '8px 20px',
    textAlign: 'center',
    minWidth: '70px',
  },
  scoreLabel: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#eee4da',
    letterSpacing: '1px',
  },
  scoreValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#ffffff',
  },
  newGameBtn: {
    backgroundColor: '#8f7a66',
    color: '#f9f6f2',
    border: 'none',
    borderRadius: '6px',
    padding: '12px 24px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginBottom: '15px',
  },
  board: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '12px',
    backgroundColor: '#bbada0',
    borderRadius: '8px',
    padding: '12px',
    position: 'relative',
    width: '100%',
    maxWidth: '470px',
    aspectRatio: '1 / 1',
    boxSizing: 'border-box',
    touchAction: 'none',
  },
  tile: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '6px',
    fontWeight: 'bold',
    userSelect: 'none',
    transition: 'background-color 0.1s',
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(238,228,218,0.73)',
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    zIndex: 10,
  },
  overlayText: {
    fontSize: '48px',
    fontWeight: 'bold',
    color: '#776e65',
  },
  overlayButtons: {
    display: 'flex',
    gap: '12px',
  },
  overlayBtn: {
    backgroundColor: '#8f7a66',
    color: '#f9f6f2',
    border: 'none',
    borderRadius: '6px',
    padding: '12px 24px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  instruction: {
    marginTop: '16px',
    color: '#776e65',
    fontSize: '16px',
  },
}
