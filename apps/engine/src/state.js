'use strict';

/**
 * ForgeCast playout state machine.
 *
 * Statuses:
 *   clear  — nothing on air
 *   cued   — a scene is armed and ready to take
 *   on_air — a scene (with its field data) is currently on the output
 *
 * Emits a 'change' event on every transition so the server can broadcast
 * fresh state to every connected client (control, dashboard, newsroom).
 */

const { EventEmitter } = require('events');

class PlayoutState extends EventEmitter {
  constructor() {
    super();
    this.status = 'clear';
    this.cued = null;   // sceneId
    this.onAir = null;  // { sceneId, data }
  }

  cue(sceneId) {
    this.cued = sceneId;
    if (this.status === 'clear') this.status = 'cued';
    this.emit('change');
    return this.toJSON();
  }

  take(sceneId, data) {
    this.onAir = { sceneId, data: data || {} };
    this.cued = null;
    this.status = 'on_air';
    this.emit('change');
    return this.toJSON();
  }

  clear() {
    this.onAir = null;
    this.cued = null;
    this.status = 'clear';
    this.emit('change');
    return this.toJSON();
  }

  toJSON() {
    return { status: this.status, cued: this.cued, onAir: this.onAir };
  }
}

module.exports = { PlayoutState };
