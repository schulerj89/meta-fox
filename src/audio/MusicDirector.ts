import * as THREE from 'three';
import { AudioManager } from './AudioManager';

// thin MusicDirector that crossfades between named loops and ducks on SFX
export class MusicDirector {
  private audio: AudioManager;
  private cur: string | null = null;
  private gain = 0.7;
  constructor(audio: AudioManager) { this.audio = audio; }
  setVolume(v:number){ this.gain=v; if (this.cur) this.audio.setMusicVolume(v); }
  play(name: string, loop=true) {
    if (this.cur===name) return;
    this.cur = name;
    this.audio.playMusic(name, loop, this.gain);
  }
  stop(){ this.cur=null; this.audio.stopMusic(); }
  duck(amt=0.25, ms=260){ this.audio.duckMusic(amt, ms); }
}
