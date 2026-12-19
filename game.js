// Las reglas no dependen del DOM ni del reloj del navegador.
export class Game {
  constructor(content) {
    this.characters = content.characters;
    this.steps = content.steps;
    this.settings = content.settings;
    this.reset();
  }

  reset() {
    this.index = 0;
    this.dared = false;
    this.completed = new Set();
    this.tried = new Set();
    this.selected = new Set();
    this.alert = null;
    this.phase = 'playing';
    this.errors = 0;
  }

  get step() {
    return this.steps[this.index];
  }

  get unlocked() {
    return this.step.mode === 'allWrongCollect' &&
      this.tried.size >= this.step.unlockAfterUnique && !this.alert;
  }

  advance() {
    const { type, id } = this.step;
    if (this.alert || type === 'montage') return false;
    if (type === 'question' && !this.completed.has(id)) return false;
    if (type === 'challenge' && !this.dared) {
      this.dared = true;
      return false;
    }
    this.index++;
    this.selected.clear();
    this.tried.clear();
    if (this.step.type === 'gift') this.alert = { type: 'gift' };
    this.phase = this.step.type === 'montage' ? 'montage' : 'playing';
    return true;
  }

  answer(id) {
    const q = this.step;
    if (q.type !== 'question' || this.phase !== 'playing' || this.alert) return;
    if (id === 'unlock' && this.unlocked) return this.complete();
    const index = q.choices.findIndex(choice => choice.id === id);
    if (q.mode === 'multiple' && id === 'confirm') {
      if (!this.selected.size) return;
      if (this.selected.size === q.correctChoiceIds.length &&
          q.correctChoiceIds.every(key => this.selected.has(key))) return this.complete();
    } else {
      if (index < 0) return;
      if (q.mode === 'multiple') {
        if (this.selected.has(id)) this.selected.delete(id);
        else this.selected.add(id);
        return 'selected';
      }
      if (q.evadingChoiceIds?.includes(id)) return 'evade';
      if (q.mode === 'allWrongCollect') {
        this.tried.add(id);
        return this.wrong(q.errorMessages[index]);
      }
      if (q.mode === 'allWrongAdvance') return this.wrong(q.errorMessage);
      if (q.correctChoiceIds.includes(id)) return this.complete();
    }
    const messages = this.settings.defaultWrongMessages;
    return this.wrong(messages[this.errors++ % messages.length]);
  }

  wrong(message) {
    this.alert = { type: 'wrong', message };
    return 'wrong';
  }

  complete() {
    this.completed.add(this.step.id);
    this.phase = 'correct';
    return 'correct';
  }

  dismiss() {
    if (!this.alert) return;
    const gift = this.alert.type === 'gift';
    this.alert = null;
    if (this.step.mode === 'allWrongAdvance') this.complete();
    if (gift || this.phase === 'correct') return 'advance';
    return this.unlocked ? 'unlock' : 'retry';
  }
}
