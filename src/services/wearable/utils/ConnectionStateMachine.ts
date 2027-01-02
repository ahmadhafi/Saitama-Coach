import { WearableError } from '../WearableErrorHandler';
import type { ConnectionStatus } from '../WearableTypes';

export interface StateTransitionRecord {
  from: ConnectionStatus;
  to: ConnectionStatus;
  atISO: string;
  reason?: string;
}

const ALLOWED_TRANSITIONS: Record<ConnectionStatus, ReadonlySet<ConnectionStatus>> = {
  disconnected: new Set([
    'disconnected',
    'scanning',
    'connecting',
    'syncing',
    'permission_denied',
    'unsupported',
    'unavailable',
    'error',
  ]),
  scanning: new Set([
    'disconnected',
    'connecting',
    'permission_denied',
    'unavailable',
    'unsupported',
    'error',
  ]),
  connecting: new Set([
    'connected',
    'waiting_for_data',
    'disconnected',
    'connection_lost',
    'permission_denied',
    'unavailable',
    'error',
  ]),
  connected: new Set([
    'waiting_for_data',
    'live',
    'syncing',
    'disconnected',
    'connection_lost',
    'error',
  ]),
  waiting_for_data: new Set([
    'live',
    'connected',
    'syncing',
    'disconnected',
    'connection_lost',
    'error',
  ]),
  live: new Set([
    'connected',
    'waiting_for_data',
    'syncing',
    'disconnected',
    'connection_lost',
    'error',
  ]),
  syncing: new Set([
    'connected',
    'live',
    'disconnected',
    'permission_denied',
    'unavailable',
    'error',
  ]),
  permission_denied: new Set([
    'disconnected',
    'scanning',
    'connecting',
    'syncing',
    'unavailable',
    'unsupported',
  ]),
  unsupported: new Set(['disconnected', 'unsupported']),
  unavailable: new Set([
    'disconnected',
    'scanning',
    'connecting',
    'syncing',
    'permission_denied',
    'unsupported',
    'error',
  ]),
  connection_lost: new Set([
    'reconnecting',
    'disconnected',
    'connecting',
    'unavailable',
    'error',
  ]),
  reconnecting: new Set([
    'connected',
    'waiting_for_data',
    'live',
    'connection_lost',
    'disconnected',
    'unavailable',
    'error',
  ]),
  error: new Set([
    'disconnected',
    'scanning',
    'connecting',
    'reconnecting',
    'syncing',
    'permission_denied',
    'unavailable',
    'unsupported',
  ]),
};

export type StateListener = (record: StateTransitionRecord) => void;

export class ConnectionStateMachine {
  private current: ConnectionStatus;
  private readonly history: StateTransitionRecord[] = [];
  private readonly listeners = new Set<StateListener>();

  constructor(initial: ConnectionStatus = 'disconnected') {
    this.current = initial;
  }

  getState(): ConnectionStatus {
    return this.current;
  }

  getHistory(): readonly StateTransitionRecord[] {
    return this.history;
  }

  canTransition(next: ConnectionStatus): boolean {
    if (next === this.current) return true;
    return ALLOWED_TRANSITIONS[this.current].has(next);
  }

  transition(next: ConnectionStatus, reason?: string): StateTransitionRecord {
    if (!this.canTransition(next)) {
      throw new WearableError(
        'INVALID_STATE_TRANSITION',
        `Cannot transition wearable state from "${this.current}" to "${next}".`,
        { details: { from: this.current, to: next, reason } }
      );
    }

    const record: StateTransitionRecord = {
      from: this.current,
      to: next,
      atISO: new Date().toISOString(),
      reason,
    };

    this.current = next;
    this.history.push(record);
    if (this.history.length > 50) {
      this.history.shift();
    }

    for (const listener of this.listeners) {
      try {
        listener(record);
      } catch {
        // Isolate subscriber errors
      }
    }

    return record;
  }

  reset(reason?: string): void {
    this.current = 'disconnected';
    this.history.push({
      from: this.current,
      to: 'disconnected',
      atISO: new Date().toISOString(),
      reason: reason ?? 'reset',
    });
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    this.listeners.clear();
  }
}
