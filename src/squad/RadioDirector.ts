export type RadioPriority = 1|2|3|4; // 1 critical … 4 flavor
export interface RadioLine { speaker: 'SPARK'|'HALO'|'DRIFT'|'COMMAND'; text: string; priority: RadioPriority; }

const COOLDOWN = 6.0;

export class RadioDirector {
  private queue: RadioLine[] = [];
  private active: { line: RadioLine; remaining: number } | null = null;
  private lastBySpeaker = new Map<string, number>();
  private onSubtitle: (line: RadioLine | null)=>void;

  constructor(onSubtitle:(line:RadioLine|null)=>void){ this.onSubtitle=onSubtitle; }

  enqueue(line: RadioLine, now: number){
    const last = this.lastBySpeaker.get(line.speaker) ?? -999;
    if (now - last < COOLDOWN && line.priority > 2) return;
    // insert by priority
    let idx = this.queue.findIndex(q=> q.priority > line.priority);
    if (idx===-1) this.queue.push(line); else this.queue.splice(idx,0,line);
    // critical interrupts
    if (this.active && line.priority < this.active.line.priority) {
      const old = this.active.line;
      this.active=null; this.onSubtitle(null);
      // ensure interrupting line is first
      const pos = this.queue.indexOf(line);
      if (pos!==-1) this.queue.splice(pos,1);
      this.queue.unshift(old);
      this.queue.unshift(line);
    }
  }

  update(dt:number, now:number){
    if (this.active){
      this.active.remaining -= dt;
      if (this.active.remaining <= 0){ this.active=null; this.onSubtitle(null); }
    }
    if (!this.active && this.queue.length){
      const next = this.queue.shift()!;
      this.active = { line: next, remaining: 2.2 };
      this.lastBySpeaker.set(next.speaker, now);
      this.onSubtitle(next);
    }
  }

  say(speaker:RadioLine['speaker'], text:string, priority:RadioPriority, now:number){
    this.enqueue({ speaker, text, priority }, now);
  }

  clear(){ this.queue.length=0; this.active=null; this.onSubtitle(null); }
}
