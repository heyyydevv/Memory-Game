// Memoria — Memory Card Game (pure JS)
// Features: difficulty levels, timer, moves, best scores in localStorage, responsive, accessible

const EMOJIS = ["🍎","🍌","🍇","🍓","🍉","🍒","🥝","🍑","🍍","🍋","🥥","🍐","🍊","🍏","🍈","🍓","🥭","🍅","🥕","🌽","🍆","🥑","🫐","🍓","🍞","🧀","🍪","🍩","🍫","🍦","🍰","🍿","🍯","🍧","🍖","🍔","🍟","🌮","🍕"];

// localStorage keys
const LS_BEST = 'memoria_best_v1';

// DOM
const boardEl = document.getElementById('board');
const movesEl = document.getElementById('moves');
const timerEl = document.getElementById('timer');
const matchesEl = document.getElementById('matches');
const bestEl = document.getElementById('best');
const difficultyEl = document.getElementById('difficulty');
const newGameBtn = document.getElementById('new-game');
const messageEl = document.getElementById('message');
const messageText = document.getElementById('message-text');
const againBtn = document.getElementById('again');
const shareBtn = document.getElementById('share');

// State
let difficulty = 'easy';
let gridSize = 4;
let totalPairs = 8;
let deck = [];
let flipped = [];
let matchedCount = 0;
let moves = 0;
let timer = null;
let seconds = 0;
let started = false;
let lockBoard = false;

// Init
function init(){
  difficulty = localStorage.getItem('memoria_difficulty') || 'easy';
  difficultyEl.value = difficulty;
  setDifficulty(difficulty);
  loadBest();
  bindEvents();
  startNewGame();
}

function setDifficulty(val){
  difficulty = val;
  localStorage.setItem('memoria_difficulty', val);
  if(val === 'easy'){ gridSize = 4; totalPairs = 8; boardEl.className = 'board easy'; }
  if(val === 'medium'){ gridSize = 6; totalPairs = 18; boardEl.className = 'board medium'; }
  if(val === 'hard'){ gridSize = 8; totalPairs = 32; boardEl.className = 'board hard'; }
}

function bindEvents(){
  difficultyEl.onchange = (e)=>{ setDifficulty(e.target.value); startNewGame(); }
  newGameBtn.onclick = startNewGame;
  againBtn.onclick = ()=>{ setMessage(false); startNewGame(); }
  shareBtn.onclick = shareScore;
}

// Game setup
function startNewGame(){
  stopTimer();
  seconds = 0; timerEl.textContent = formatTime(seconds);
  started = false;
  moves = 0; movesEl.textContent = moves;
  matchedCount = 0; matchesEl.textContent = matchedCount + '/' + totalPairs;
  flipped = []; deck = [];
  lockBoard = false;
  buildDeck();
  renderBoard();
  updateBestDisplay();
  setMessage(false);
}

function buildDeck(){
  const need = totalPairs;
  // select unique emojis
  const pool = shuffleArray(EMOJIS.slice()).slice(0, need);
  deck = shuffleArray([...pool, ...pool]); // duplicate & shuffle
  // if deck too small/large adapt (should match grid area)
}

function renderBoard(){
  boardEl.innerHTML = '';
  const totalCards = deck.length;
  // create cards
  deck.forEach((emoji, idx) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('role','button');
    card.setAttribute('aria-label','Memory card');
    card.dataset.index = idx;
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-front">${emoji}</div>
        <div class="card-face card-back">?</div>
      </div>
    `;
    card.onclick = ()=> onCardClick(card, emoji, idx);
    boardEl.appendChild(card);
  });
  // small animation
  Array.from(boardEl.children).forEach((c,i)=> c.style.transitionDelay = (i*8) + 'ms');
}

// Card click handler
function onCardClick(card, emoji, idx){
  if(lockBoard) return;
  if(card.classList.contains('is-flipped')) return;
  if(!started){ startTimer(); started=true; }
  // flip
  card.classList.add('is-flipped');
  flipped.push({card, emoji, idx});
  if(flipped.length === 2){
    moves++; movesEl.textContent = moves;
    checkMatch();
  }
}

function checkMatch(){
  const [a,b] = flipped;
  if(a.emoji === b.emoji){
    // matched
    a.card.classList.add('matched');
    b.card.classList.add('matched');
    matchedCount++;
    matchesEl.textContent = matchedCount + '/' + totalPairs;
    flipped = [];
    if(matchedCount === totalPairs) onWin();
  } else {
    lockBoard = true;
    setTimeout(()=>{
      a.card.classList.remove('is-flipped');
      b.card.classList.remove('is-flipped');
      flipped = [];
      lockBoard = false;
    }, 800);
  }
}

function onWin(){
  stopTimer();
  const time = seconds;
  const stats = {moves, time, difficulty};
  saveBestIfNeeded(stats);
  showWinMessage(stats);
}

// Timer
function startTimer(){
  timer = setInterval(()=>{ seconds++; timerEl.textContent = formatTime(seconds); },1000);
}

function stopTimer(){
  if(timer) clearInterval(timer); timer = null;
}

// Utilities
function formatTime(s){
  const mm = String(Math.floor(s/60)).padStart(2,'0');
  const ss = String(s % 60).padStart(2,'0');
  return `${mm}:${ss}`;
}

function shuffleArray(arr){
  for(let i=arr.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}

// Best score storage (based on moves then time)
function loadBest(){
  const raw = localStorage.getItem(LS_BEST);
  if(raw) return JSON.parse(raw);
  return null;
}

function saveBestIfNeeded(stats){
  const raw = localStorage.getItem(LS_BEST);
  let best = raw ? JSON.parse(raw) : null;
  // Evaluate: lower moves better; if tie prefer lower time
  if(!best || stats.moves < best.moves || (stats.moves === best.moves && stats.time < best.time)){
    best = stats;
    localStorage.setItem(LS_BEST, JSON.stringify(best));
  }
  updateBestDisplay();
}

function updateBestDisplay(){
  const raw = localStorage.getItem(LS_BEST);
  if(!raw){ bestEl.textContent = '—'; return; }
  const b = JSON.parse(raw);
  bestEl.textContent = `${b.difficulty[0].toUpperCase()+b.difficulty.slice(1)} • ${b.moves}m • ${formatTime(b.time)}`;
}

// Win message
function showWinMessage(stats){
  messageText.textContent = `You finished ${stats.difficulty} in ${formatTime(stats.time)} with ${stats.moves} moves.`;
  setMessage(true);
}

// message toggle
function setMessage(show){
  messageEl.hidden = !show;
  if(show) messageEl.style.display = 'flex';
  else messageEl.style.display = 'none';
}

// Share score (simple text share)
function shareScore(){
  const raw = localStorage.getItem(LS_BEST);
  if(!raw) return alert('No score to share yet');
  const b = JSON.parse(raw);
  const text = `Memoria • Best: ${b.difficulty} • ${b.moves} moves • ${formatTime(b.time)} — Can you beat it?`;
  if(navigator.share){ navigator.share({title:'Memoria Score', text}); }
  else{ navigator.clipboard.writeText(text).then(()=> alert('Score copied to clipboard!')); }
}

// init
init();
