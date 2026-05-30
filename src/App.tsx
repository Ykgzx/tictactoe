import { useState, useEffect, useCallback } from 'react'
import { getAIMove } from './services/geminiService'
import './App.css'

type CellValue = 'X' | 'O' | null;

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

const WINNING_COMBINATIONS = [
  // Rows
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  // Columns
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  // Diagonals
  [0, 4, 8],
  [2, 4, 6],
];

function getWinner(squares: CellValue[]): { winner: CellValue; line: number[] } | null {
  for (const combination of WINNING_COMBINATIONS) {
    const [a, b, c] = combination;
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: combination };
    }
  }
  return null;
}

function isDraw(squares: CellValue[]): boolean {
  return squares.every((cell) => cell !== null) && !getWinner(squares);
}

function App() {
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [aiThinking, setAiThinking] = useState(false);
  const [score, setScore] = useState({ player: 0, ai: 0, draw: 0 });
  const [winningLine, setWinningLine] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const result = getWinner(board);
  const gameOver = !!result || isDraw(board);

  // AI turn
  const makeAIMove = useCallback(async () => {
    if (gameOver || isPlayerTurn || aiThinking) return;

    setAiThinking(true);
    setErrorMsg('');

    // Small delay to make it feel more natural
    await new Promise((resolve) => setTimeout(resolve, 600));

    try {
      const move = await getAIMove(board, API_KEY);
      setBoard((prev) => {
        const newBoard = [...prev];
        if (newBoard[move] === null) {
          newBoard[move] = 'O';
        }
        return newBoard;
      });
      setIsPlayerTurn(true);
    } catch (error) {
      console.error('AI move failed:', error);
      if (error instanceof Error) {
        setErrorMsg(error.message);
      }
    } finally {
      setAiThinking(false);
    }
  }, [board, isPlayerTurn, gameOver, aiThinking]);

  useEffect(() => {
    if (!isPlayerTurn && !gameOver) {
      makeAIMove();
    }
  }, [isPlayerTurn, gameOver, makeAIMove]);

  // Check winner after each board update
  useEffect(() => {
    const res = getWinner(board);
    if (res) {
      setWinningLine(res.line);
      if (res.winner === 'X') {
        setScore((prev) => ({ ...prev, player: prev.player + 1 }));
      } else {
        setScore((prev) => ({ ...prev, ai: prev.ai + 1 }));
      }
    } else if (isDraw(board)) {
      setScore((prev) => ({ ...prev, draw: prev.draw + 1 }));
    }
  }, [board]);

  function handleCellClick(index: number) {
    if (board[index] || !isPlayerTurn || gameOver || aiThinking) return;

    const newBoard = [...board];
    newBoard[index] = 'X';
    setBoard(newBoard);
    setIsPlayerTurn(false);
    setErrorMsg('');
  }

  function resetGame() {
    setBoard(Array(9).fill(null));
    setIsPlayerTurn(true);
    setAiThinking(false);
    setWinningLine([]);
    setErrorMsg('');
  }

  function getStatusClass(): string {
    if (result) {
      return result.winner === 'X' ? 'winner-player' : 'winner-ai';
    }
    if (isDraw(board)) return 'draw';
    if (aiThinking) return 'ai-thinking';
    return 'your-turn';
  }

  function getStatusText(): string {
    if (result) {
      return result.winner === 'X' ? '🎉 คุณชนะ!' : '🤖 AI ชนะ!';
    }
    if (isDraw(board)) return '🤝 เสมอ!';
    if (aiThinking) return 'AI กำลังคิด';
    return 'ตาคุณ (X)';
  }

  return (
    <div className="game-background">
      <div className="fade-in" style={{ width: '100%', maxWidth: 420, margin: '0 20px' }}>
        <div className="glass-card">
          <h1 className="game-title">Tic Tac Toe</h1>
          <p className="game-subtitle">Player vs AI</p>

          {/* Score Bar */}
          <div className="score-bar">
            <div className="score-item">
              <div className="score-label player-label">คุณ (X)</div>
              <div className="score-value">{score.player}</div>
            </div>
            <div className="score-divider" />
            <div className="score-item">
              <div className="score-label draw-label">เสมอ</div>
              <div className="score-value">{score.draw}</div>
            </div>
            <div className="score-divider" />
            <div className="score-item">
              <div className="score-label ai-label">AI (O)</div>
              <div className="score-value">{score.ai}</div>
            </div>
          </div>

          {/* Status */}
          <div className={`status-bar ${getStatusClass()}`}>
            {getStatusText()}
            {aiThinking && (
              <span className="thinking-dots">
                <span />
                <span />
                <span />
              </span>
            )}
          </div>

          {/* Error */}
          {errorMsg && <div className="api-key-error">{errorMsg}</div>}

          {/* Board */}
          <div className="game-board">
            {board.map((cell, index) => {
              const isWinning = winningLine.includes(index);
              const cellClass = [
                'game-cell',
                cell === 'X' ? 'cell-x' : cell === 'O' ? 'cell-o' : '',
                cell ? 'occupied' : '',
                aiThinking || !isPlayerTurn ? 'disabled' : '',
                isWinning ? 'winning-cell' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={index}
                  id={`cell-${index}`}
                  className={cellClass}
                  onClick={() => handleCellClick(index)}
                  disabled={aiThinking || !!cell || gameOver}
                  aria-label={`Cell ${index}: ${cell || 'empty'}`}
                >
                  {cell}
                </button>
              );
            })}
          </div>

          {/* Button */}
          <button className="btn-primary" onClick={resetGame}>
            {gameOver ? 'เล่นอีกครั้ง' : 'เริ่มใหม่'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
