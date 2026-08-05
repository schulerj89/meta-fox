import './style.css';
import { GameState } from './core/GameState';
import { GameApp } from './core/GameApp';

const appEl = document.getElementById('app')!;
const state = new GameState();
const game = new GameApp(appEl, state);
game.init();

// keyboard: unlock audio on first interaction
window.addEventListener('pointerdown', ()=> { if (game.audio.ctx?.state==='suspended') game.audio.ctx.resume(); }, { once:true });
window.addEventListener('keydown', ()=> { if (game.audio.ctx?.state==='suspended') game.audio.ctx.resume(); }, { once:true });
