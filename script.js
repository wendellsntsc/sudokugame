// script.js - Versão PRO

let board = [];
let solution = [];
let timerInterval = null;
let seconds = 0;
let selectedCell = null;
let difficulty = 'medium';
let hintsUsed = 0;
let maxHints = 3;
let gameCompleted = false;

// Configurações por dificuldade
const difficultyConfig = {
  easy: { emptyCells: 40, hints: 3 },
  medium: { emptyCells: 50, hints: 2 },
  hard: { emptyCells: 60, hints: 1 }
};

// Verifica se estamos na página do jogo
if (document.getElementById('sudokuBoard')) {
  initGame();
} else if (document.getElementById('statsPanel')) {
  loadStatsOnHome();
}

// =============== FUNÇÕES DA TELA INICIAL ===============
function loadStatsOnHome() {
  const stats = JSON.parse(localStorage.getItem('sudokuStats')) || { games: 0, wins: 0 };
  const best = JSON.parse(localStorage.getItem('sudokuBestTimes')) || {};
  document.getElementById('bestEasy').textContent = best.easy ? formatTime(best.easy) : '—';
  document.getElementById('bestMedium').textContent = best.medium ? formatTime(best.medium) : '—';
  document.getElementById('bestHard').textContent = best.hard ? formatTime(best.hard) : '—';
}

// =============== FUNÇÕES DO JOGO ===============
function initGame() {
  const urlParams = new URLSearchParams(window.location.search);
  difficulty = urlParams.get('difficulty') || 'medium';
  const config = difficultyConfig[difficulty] || difficultyConfig.medium;
  maxHints = config.hints;
  hintsUsed = 0;

  updateHintDisplay();
  generateValidPuzzle(config.emptyCells);
  renderBoard();
  startTimer();
  setupEventListeners();
  loadStats(); // para atualizar estatísticas

  // Foco no jogo para teclado
  document.body.addEventListener('keydown', handleKeyboardInput);
}

function setupEventListeners() {
  document.getElementById('restartBtn').addEventListener('click', restartGame);
  document.getElementById('backBtn').addEventListener('click', () => {
    clearInterval(timerInterval);
    window.location.href = 'index.html';
  });
  document.getElementById('hintBtn').addEventListener('click', useHint);
  document.getElementById('playAgainBtn').addEventListener('click', restartGame);

  // Teclado na tela
  document.querySelectorAll('.pad-buttons button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!selectedCell || gameCompleted) return;
      const num = btn.getAttribute('data-num');
      handleInput(num);
    });
  });
}

function handleKeyboardInput(e) {
  if (gameCompleted || !selectedCell) return;
  if (e.key >= '1' && e.key <= '9') {
    handleInput(e.key);
  } else if (e.key === 'Backspace' || e.key === 'Delete') {
    handleInput('0');
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    moveSelection(e.key);
  }
}

function moveSelection(direction) {
  if (!selectedCell) return;
  const row = parseInt(selectedCell.dataset.row);
  const col = parseInt(selectedCell.dataset.col);
  let newRow = row, newCol = col;

  switch(direction) {
    case 'ArrowUp': newRow = Math.max(0, row - 1); break;
    case 'ArrowDown': newRow = Math.min(8, row + 1); break;
    case 'ArrowLeft': newCol = Math.max(0, col - 1); break;
    case 'ArrowRight': newCol = Math.min(8, col + 1); break;
  }

  const newCell = document.querySelector(`.cell[data-row="${newRow}"][data-col="${newCol}"]`);
  if (newCell) {
    document.querySelectorAll('.cell').forEach(c => c.classList.remove('highlight'));
    newCell.click(); // dispara o highlight
  }
}

function handleInput(value) {
  const num = parseInt(value);
  const row = parseInt(selectedCell.dataset.row);
  const col = parseInt(selectedCell.dataset.col);

  if (num === 0) {
    // Apagar
    if (!board[row][col]) return; // já está vazio
    selectedCell.textContent = '';
    selectedCell.classList.remove('user-input', 'error');
    board[row][col] = 0;
  } else {
    // Inserir número
    board[row][col] = num;
    selectedCell.textContent = num;
    selectedCell.classList.add('user-input');
    validateCell(row, col);
  }

  if (isBoardComplete()) {
    checkVictory();
  }
    // Destaca números iguais e verifica conclusão
  highlightSameNumbers(num === 0 ? null : num);
}

function useHint() {
  if (hintsUsed >= maxHints || gameCompleted) return;
  
  // Encontra uma célula vazia
  const emptyCells = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        emptyCells.push({ r, c });
      }
    }
  }

  if (emptyCells.length === 0) return;

  const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  board[r][c] = solution[r][c];
  
  const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
  cell.textContent = solution[r][c];
  cell.classList.add('user-input');
  cell.style.animation = 'none';
  setTimeout(() => cell.style.animation = 'popIn 0.3s ease-out', 10);

  hintsUsed++;
  updateHintDisplay();
}

function updateHintDisplay() {
  document.getElementById('hintCount').textContent = maxHints - hintsUsed;
  document.getElementById('hintBtn').disabled = hintsUsed >= maxHints;
}

function startTimer() {
  seconds = 0;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    seconds++;
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  document.getElementById('time').textContent = `${mins}:${secs}`;
}

function restartGame() {
  clearInterval(timerInterval);
  gameCompleted = false;
  document.getElementById('winModal').classList.add('hidden');
  initGame();
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// =============== GERADOR DE SUDOKU VERDADEIRO ===============
function generateValidPuzzle(emptyCells) {
  // Gera uma solução válida
  solution = createEmptyBoard();
  fillBoard(solution);
  
  // Cria o tabuleiro removendo células
  board = JSON.parse(JSON.stringify(solution));
  removeNumbers(board, emptyCells);
}

function createEmptyBoard() {
  return Array(9).fill().map(() => Array(9).fill(0));
}

function fillBoard(board) {
  const nums = [1,2,3,4,5,6,7,8,9];
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      if (board[i][j] === 0) {
        const shuffled = [...nums].sort(() => Math.random() - 0.5);
        for (let num of shuffled) {
          if (isValidPlacement(board, i, j, num)) {
            board[i][j] = num;
            if (fillBoard(board)) return true;
            board[i][j] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function removeNumbers(board, count) {
  let removed = 0;
  while (removed < count) {
    const row = Math.floor(Math.random() * 9);
    const col = Math.floor(Math.random() * 9);
    if (board[row][col] !== 0) {
      const backup = board[row][col];
      board[row][col] = 0;
      if (!hasUniqueSolution(JSON.parse(JSON.stringify(board)))) {
        board[row][col] = backup; // restaura se não tiver solução única
      } else {
        removed++;
      }
    }
  }
}

function hasUniqueSolution(board) {
  let count = 0;
  function solve(b) {
    if (count > 1) return;
    const empty = findEmpty(b);
    if (!empty) {
      count++;
      return;
    }
    const [row, col] = empty;
    for (let num = 1; num <= 9; num++) {
      if (isValidPlacement(b, row, col, num)) {
        b[row][col] = num;
        solve(b);
        b[row][col] = 0;
      }
    }
  }
  solve(board);
  return count === 1;
}

function findEmpty(board) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) return [r, c];
    }
  }
  return null;
}

function isValidPlacement(board, row, col, num) {
  // Linha
  for (let c = 0; c < 9; c++) {
    if (board[row][c] === num) return false;
  }
  // Coluna
  for (let r = 0; r < 9; r++) {
    if (board[r][col] === num) return false;
  }
  // Caixa 3x3
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (board[r][c] === num) return false;
    }
  }
  return true;
}

// =============== RENDER E VALIDAÇÃO ===============
function renderBoard() {
  const boardEl = document.getElementById('sudokuBoard');
  boardEl.innerHTML = '';

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = row;
      cell.dataset.col = col;

      if (board[row][col] !== 0) {
        cell.textContent = board[row][col];
        cell.classList.add('given');
      }

      cell.addEventListener('click', () => {
        if (gameCompleted) return;
        document.querySelectorAll('.cell').forEach(c => c.classList.remove('highlight'));
        highlightRelatedCells(row, col);
        selectedCell = cell;
      });

      boardEl.appendChild(cell);
    }
  }
}

function highlightRelatedCells(row, col) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
      const sameRow = r === row;
      const sameCol = c === col;
      const sameBox = Math.floor(r/3) === Math.floor(row/3) && Math.floor(c/3) === Math.floor(col/3);
      if (sameRow || sameCol || sameBox) {
        cell.classList.add('highlight');
      }
    }
  }
}

function validateCell(row, col) {
  const value = board[row][col];
  const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
  if (value === 0) return;

  let hasConflict = false;
  for (let c = 0; c < 9; c++) if (c !== col && board[row][c] === value) hasConflict = true;
  for (let r = 0; r < 9; r++) if (r !== row && board[r][col] === value) hasConflict = true;

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === value) hasConflict = true;
    }
  }

  if (hasConflict) {
    cell.classList.add('error');
  } else {
    cell.classList.remove('error');
  }
}

// Destaca todas as células com o mesmo número
function highlightSameNumbers(num) {
  // Remove destaque anterior
  document.querySelectorAll('.cell.same-number').forEach(cell => {
    cell.classList.remove('same-number');
  });

  if (!num || num === 0) return;

  // Adiciona destaque a todas as células com esse número
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === num) {
        const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        if (cell) cell.classList.add('same-number');
      }
    }
  }

  // Verifica se todas as 9 instâncias desse número estão presentes e corretas
  checkNumberCompletion(num);
}

// Verifica se um número (1-9) foi totalmente preenchido e está correto
function checkNumberCompletion(num) {
  let count = 0;
  let allCorrect = true;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (solution[r][c] === num) {
        if (board[r][c] === num) {
          count++;
        } else {
          allCorrect = false;
        }
      }
    }
  }

  // Se todas as 9 posições do número estão corretas
  if (allCorrect && count === 9) {
    showNumberCompletedMessage(num);
  }
}

// Mostra mensagem de conclusão
function showNumberCompletedMessage(num) {
  // Remove mensagens anteriores
  const existing = document.getElementById('number-complete-msg');
  if (existing) existing.remove();

  const msg = document.createElement('div');
  msg.id = 'number-complete-msg';
  msg.textContent = `✅ Número ${num} completo!`;
  msg.className = 'number-complete-message';
  document.body.appendChild(msg);

  // Remove após 2 segundos
  setTimeout(() => {
    if (msg.parentNode) msg.parentNode.removeChild(msg);
  }, 2000);
}

function isBoardComplete() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) return false;
    }
  }
  return true;
}

function checkVictory() {
  // Verifica se está 100% correto
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) {
        return; // não venceu
      }
    }
  }
  winGame();
}

function winGame() {
  gameCompleted = true;
  clearInterval(timerInterval);
  
  // Salva estatísticas
  saveStats(true, seconds);

  // Mostra modal
  document.getElementById('finalTime').textContent = formatTime(seconds);
  document.getElementById('winModal').classList.remove('hidden');
}

// =============== ESTATÍSTICAS ===============
function loadStats() {
  const stats = JSON.parse(localStorage.getItem('sudokuStats')) || { games: 0, wins: 0 };
  // Atualiza ao iniciar jogo
  stats.games = (stats.games || 0) + 1;
  localStorage.setItem('sudokuStats', JSON.stringify(stats));
}

function saveStats(isWin, time) {
  const stats = JSON.parse(localStorage.getItem('sudokuStats')) || { games: 0, wins: 0 };
  if (isWin) {
    stats.wins = (stats.wins || 0) + 1;
  }
  localStorage.setItem('sudokuStats', JSON.stringify(stats));

  // Salva recorde
  const best = JSON.parse(localStorage.getItem('sudokuBestTimes')) || {};
  if (!best[difficulty] || time < best[difficulty]) {
    best[difficulty] = time;
    localStorage.setItem('sudokuBestTimes', JSON.stringify(best));
  }
}