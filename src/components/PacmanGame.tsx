import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// 게임 상수
const CELL_SIZE = 20;
const ROWS = 21;
const COLS = 21;
const PACMAN_SPEED = 150;
const GHOST_SPEED = 200;

// 방향
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

// 맵 정의 (0: 빈공간, 1: 벽, 2: 점, 3: 파워펠릿)
const createInitialMap = () => [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
  [1,3,1,1,2,1,1,1,1,2,1,2,1,1,1,1,2,1,1,3,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,2,1,1,1,1,1,1,1,2,1,2,1,1,2,1],
  [1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1],
  [1,1,1,1,2,1,1,1,1,0,1,0,1,1,1,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,0,1,1,1,0,1,2,1,1,1,1],
  [0,0,0,0,2,0,0,1,0,0,0,0,0,1,0,0,2,0,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,1,1,0,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,1,1,0,1,2,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,1,1,1,2,1,2,1,1,1,1,2,1,1,2,1],
  [1,3,2,1,2,2,2,2,2,2,0,2,2,2,2,2,2,1,2,3,1],
  [1,1,2,1,2,1,2,1,1,1,1,1,1,1,2,1,2,1,2,1,1],
  [1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

interface Position {
  x: number;
  y: number;
}

interface Ghost {
  pos: Position;
  direction: Direction;
  color: string;
  scared: boolean;
}

export function PacmanGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [map, setMap] = useState(createInitialMap());

  const pacmanRef = useRef<Position>({ x: 10, y: 15 });
  const directionRef = useRef<Direction>('NONE');
  const nextDirectionRef = useRef<Direction>('NONE');
  const mouthOpenRef = useRef(true);
  const powerModeRef = useRef(false);
  const powerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ghostsRef = useRef<Ghost[]>([
    { pos: { x: 9, y: 9 }, direction: 'LEFT', color: '#FF0000', scared: false },
    { pos: { x: 10, y: 9 }, direction: 'UP', color: '#00FFFF', scared: false },
    { pos: { x: 11, y: 9 }, direction: 'RIGHT', color: '#FFB8FF', scared: false },
    { pos: { x: 10, y: 10 }, direction: 'DOWN', color: '#FFB852', scared: false },
  ]);

  const resetGame = useCallback(() => {
    pacmanRef.current = { x: 10, y: 15 };
    directionRef.current = 'NONE';
    nextDirectionRef.current = 'NONE';
    mouthOpenRef.current = true;
    powerModeRef.current = false;
    ghostsRef.current = [
      { pos: { x: 9, y: 9 }, direction: 'LEFT', color: '#FF0000', scared: false },
      { pos: { x: 10, y: 9 }, direction: 'UP', color: '#00FFFF', scared: false },
      { pos: { x: 11, y: 9 }, direction: 'RIGHT', color: '#FFB8FF', scared: false },
      { pos: { x: 10, y: 10 }, direction: 'DOWN', color: '#FFB852', scared: false },
    ];
    setMap(createInitialMap());
    setScore(0);
    setLives(3);
    setGameOver(false);
    setGameWon(false);
    setIsPaused(true);
    if (powerTimerRef.current) {
      clearTimeout(powerTimerRef.current);
    }
  }, []);

  const canMove = useCallback((x: number, y: number, currentMap: number[][]) => {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) {
      // 터널 처리
      if (y === 9 && (x < 0 || x >= COLS)) return true;
      return false;
    }
    return currentMap[y][x] !== 1;
  }, []);

  const getNextPosition = useCallback((pos: Position, dir: Direction): Position => {
    let newX = pos.x;
    let newY = pos.y;

    switch (dir) {
      case 'UP': newY--; break;
      case 'DOWN': newY++; break;
      case 'LEFT': newX--; break;
      case 'RIGHT': newX++; break;
    }

    // 터널 처리
    if (newX < 0) newX = COLS - 1;
    if (newX >= COLS) newX = 0;

    return { x: newX, y: newY };
  }, []);

  // 키보드 입력 처리
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver || gameWon) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          nextDirectionRef.current = 'UP';
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          nextDirectionRef.current = 'DOWN';
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          nextDirectionRef.current = 'LEFT';
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          nextDirectionRef.current = 'RIGHT';
          e.preventDefault();
          break;
        case ' ':
          setIsPaused(p => !p);
          e.preventDefault();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameWon]);

  // 게임 렌더링
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 배경
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 맵 그리기
    map.forEach((row, y) => {
      row.forEach((cell, x) => {
        const px = x * CELL_SIZE;
        const py = y * CELL_SIZE;

        if (cell === 1) {
          // 벽
          ctx.fillStyle = '#2121DE';
          ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
          ctx.strokeStyle = '#5555FF';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        } else if (cell === 2) {
          // 점
          ctx.fillStyle = '#FFB8AE';
          ctx.beginPath();
          ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell === 3) {
          // 파워펠릿
          ctx.fillStyle = '#FFB8AE';
          ctx.beginPath();
          ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    });

    // 유령 그리기
    ghostsRef.current.forEach(ghost => {
      const gx = ghost.pos.x * CELL_SIZE + CELL_SIZE / 2;
      const gy = ghost.pos.y * CELL_SIZE + CELL_SIZE / 2;

      ctx.fillStyle = ghost.scared ? '#0000FF' : ghost.color;

      // 유령 몸체
      ctx.beginPath();
      ctx.arc(gx, gy - 2, CELL_SIZE / 2 - 2, Math.PI, 0, false);
      ctx.lineTo(gx + CELL_SIZE / 2 - 2, gy + CELL_SIZE / 2 - 4);

      // 물결 모양 하단
      for (let i = 0; i < 3; i++) {
        const waveX = gx + CELL_SIZE / 2 - 2 - (i + 1) * ((CELL_SIZE - 4) / 3);
        ctx.lineTo(waveX + (CELL_SIZE - 4) / 6, gy + CELL_SIZE / 2 - 8);
        ctx.lineTo(waveX, gy + CELL_SIZE / 2 - 4);
      }

      ctx.closePath();
      ctx.fill();

      // 눈
      if (!ghost.scared) {
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(gx - 4, gy - 4, 4, 0, Math.PI * 2);
        ctx.arc(gx + 4, gy - 4, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#00F';
        ctx.beginPath();
        ctx.arc(gx - 4, gy - 4, 2, 0, Math.PI * 2);
        ctx.arc(gx + 4, gy - 4, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 겁먹은 눈
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(gx - 4, gy - 2, 2, 0, Math.PI * 2);
        ctx.arc(gx + 4, gy - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 팩맨 그리기
    const pacman = pacmanRef.current;
    const px = pacman.x * CELL_SIZE + CELL_SIZE / 2;
    const py = pacman.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();

    let startAngle = 0;
    let endAngle = 2 * Math.PI;

    if (mouthOpenRef.current) {
      switch (directionRef.current) {
        case 'RIGHT':
          startAngle = 0.2 * Math.PI;
          endAngle = 1.8 * Math.PI;
          break;
        case 'LEFT':
          startAngle = 1.2 * Math.PI;
          endAngle = 0.8 * Math.PI;
          break;
        case 'UP':
          startAngle = 1.7 * Math.PI;
          endAngle = 1.3 * Math.PI;
          break;
        case 'DOWN':
          startAngle = 0.7 * Math.PI;
          endAngle = 0.3 * Math.PI;
          break;
      }
    }

    ctx.arc(px, py, CELL_SIZE / 2 - 2, startAngle, endAngle);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();

    // 게임 오버 또는 승리 텍스트
    if (gameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FF0000';
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
      ctx.font = '16px Arial';
      ctx.fillStyle = '#FFF';
      ctx.fillText('Press "New Game" to restart', canvas.width / 2, canvas.height / 2 + 30);
    }

    if (gameWon) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#00FF00';
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('YOU WIN!', canvas.width / 2, canvas.height / 2);
      ctx.font = '16px Arial';
      ctx.fillStyle = '#FFF';
      ctx.fillText('Press "New Game" to play again', canvas.width / 2, canvas.height / 2 + 30);
    }

    if (isPaused && !gameOver && !gameWon) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFF';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2 - 20);
      ctx.font = '14px Arial';
      ctx.fillText('Press SPACE or Start to play', canvas.width / 2, canvas.height / 2 + 10);
      ctx.fillText('Use Arrow Keys or WASD to move', canvas.width / 2, canvas.height / 2 + 30);
    }
  }, [map, gameOver, gameWon, isPaused]);

  // 팩맨 이동
  useEffect(() => {
    if (isPaused || gameOver || gameWon) return;

    const movePacman = () => {
      const pacman = pacmanRef.current;

      // 다음 방향으로 이동 가능하면 방향 전환
      const nextPos = getNextPosition(pacman, nextDirectionRef.current);
      if (canMove(nextPos.x, nextPos.y, map)) {
        directionRef.current = nextDirectionRef.current;
      }

      // 현재 방향으로 이동
      if (directionRef.current !== 'NONE') {
        const newPos = getNextPosition(pacman, directionRef.current);
        if (canMove(newPos.x, newPos.y, map)) {
          pacmanRef.current = newPos;
          mouthOpenRef.current = !mouthOpenRef.current;

          // 점 먹기
          const cell = map[newPos.y]?.[newPos.x];
          if (cell === 2) {
            setMap(prev => {
              const newMap = prev.map(row => [...row]);
              newMap[newPos.y][newPos.x] = 0;
              return newMap;
            });
            setScore(s => {
              const newScore = s + 10;
              setHighScore(h => Math.max(h, newScore));
              return newScore;
            });
          } else if (cell === 3) {
            setMap(prev => {
              const newMap = prev.map(row => [...row]);
              newMap[newPos.y][newPos.x] = 0;
              return newMap;
            });
            setScore(s => {
              const newScore = s + 50;
              setHighScore(h => Math.max(h, newScore));
              return newScore;
            });
            // 파워 모드 활성화
            powerModeRef.current = true;
            ghostsRef.current.forEach(g => g.scared = true);

            if (powerTimerRef.current) {
              clearTimeout(powerTimerRef.current);
            }
            powerTimerRef.current = setTimeout(() => {
              powerModeRef.current = false;
              ghostsRef.current.forEach(g => g.scared = false);
            }, 5000);
          }
        }
      }
    };

    const interval = setInterval(movePacman, PACMAN_SPEED);
    return () => clearInterval(interval);
  }, [isPaused, gameOver, gameWon, map, canMove, getNextPosition]);

  // 유령 이동
  useEffect(() => {
    if (isPaused || gameOver || gameWon) return;

    const moveGhosts = () => {
      ghostsRef.current.forEach(ghost => {
        const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
        const validDirs = directions.filter(dir => {
          const nextPos = getNextPosition(ghost.pos, dir);
          return canMove(nextPos.x, nextPos.y, map);
        });

        if (validDirs.length > 0) {
          // 유령이 겁먹었을 때는 팩맨에서 멀어지는 방향으로
          if (ghost.scared) {
            const pacman = pacmanRef.current;
            validDirs.sort((a, b) => {
              const posA = getNextPosition(ghost.pos, a);
              const posB = getNextPosition(ghost.pos, b);
              const distA = Math.abs(posA.x - pacman.x) + Math.abs(posA.y - pacman.y);
              const distB = Math.abs(posB.x - pacman.x) + Math.abs(posB.y - pacman.y);
              return distB - distA; // 멀어지는 방향
            });
          } else {
            // 30% 확률로 팩맨 추적, 70% 랜덤
            if (Math.random() < 0.3) {
              const pacman = pacmanRef.current;
              validDirs.sort((a, b) => {
                const posA = getNextPosition(ghost.pos, a);
                const posB = getNextPosition(ghost.pos, b);
                const distA = Math.abs(posA.x - pacman.x) + Math.abs(posA.y - pacman.y);
                const distB = Math.abs(posB.x - pacman.x) + Math.abs(posB.y - pacman.y);
                return distA - distB;
              });
            } else {
              // 랜덤 셔플
              for (let i = validDirs.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [validDirs[i], validDirs[j]] = [validDirs[j], validDirs[i]];
              }
            }
          }

          ghost.direction = validDirs[0];
          ghost.pos = getNextPosition(ghost.pos, ghost.direction);
        }
      });
    };

    const interval = setInterval(moveGhosts, GHOST_SPEED);
    return () => clearInterval(interval);
  }, [isPaused, gameOver, gameWon, map, canMove, getNextPosition]);

  // 충돌 감지
  useEffect(() => {
    if (isPaused || gameOver || gameWon) return;

    const checkCollision = () => {
      const pacman = pacmanRef.current;

      ghostsRef.current.forEach((ghost, index) => {
        if (ghost.pos.x === pacman.x && ghost.pos.y === pacman.y) {
          if (ghost.scared) {
            // 유령 먹기
            setScore(s => {
              const newScore = s + 200;
              setHighScore(h => Math.max(h, newScore));
              return newScore;
            });
            // 유령 리셋
            ghostsRef.current[index].pos = { x: 10, y: 9 };
            ghostsRef.current[index].scared = false;
          } else {
            // 팩맨 죽음
            setLives(l => {
              if (l <= 1) {
                setGameOver(true);
                return 0;
              }
              // 위치 리셋
              pacmanRef.current = { x: 10, y: 15 };
              directionRef.current = 'NONE';
              nextDirectionRef.current = 'NONE';
              return l - 1;
            });
          }
        }
      });
    };

    const interval = setInterval(checkCollision, 50);
    return () => clearInterval(interval);
  }, [isPaused, gameOver, gameWon]);

  // 승리 조건 확인
  useEffect(() => {
    const hasDotsLeft = map.some(row => row.some(cell => cell === 2 || cell === 3));
    if (!hasDotsLeft && !gameOver && !isPaused) {
      setGameWon(true);
      setHighScore(h => Math.max(h, score));
    }
  }, [map, gameOver, isPaused, score]);

  // 렌더링 루프
  useEffect(() => {
    const render = () => {
      draw();
      requestAnimationFrame(render);
    };
    const animationId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationId);
  }, [draw]);

  return (
    <Card className="w-fit bg-gray-900 border-blue-500">
      <CardHeader className="pb-2">
        <CardTitle className="text-center text-yellow-400 text-2xl font-bold">
          PAC-MAN
        </CardTitle>
        <div className="flex justify-between text-white mt-2">
          <div className="text-sm">
            <span className="text-gray-400">Score: </span>
            <span className="text-yellow-400 font-bold">{score}</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-400">High Score: </span>
            <span className="text-green-400 font-bold">{highScore}</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-400">Lives: </span>
            <span className="text-red-400">{'❤️'.repeat(lives)}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <canvas
          ref={canvasRef}
          width={COLS * CELL_SIZE}
          height={ROWS * CELL_SIZE}
          className="border-2 border-blue-500 rounded"
        />
        <div className="flex gap-2">
          <Button
            onClick={() => setIsPaused(p => !p)}
            disabled={gameOver || gameWon}
            variant="outline"
            className="bg-blue-600 hover:bg-blue-700 text-white border-blue-400"
          >
            {isPaused ? 'Start' : 'Pause'}
          </Button>
          <Button
            onClick={resetGame}
            variant="outline"
            className="bg-green-600 hover:bg-green-700 text-white border-green-400"
          >
            New Game
          </Button>
        </div>
        <div className="text-gray-400 text-xs text-center">
          <p>Arrow Keys or WASD to move | SPACE to pause</p>
        </div>
      </CardContent>
    </Card>
  );
}
