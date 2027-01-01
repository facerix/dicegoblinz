import { h } from '/src/domUtils.js';
import { DICE_SIDES, formatDice, parseDice, rollDice } from '/src/dice.js';
import type { DiceFormula, DiceSides, Roll, Room } from '/src/dice.js';
import { required } from '/src/ui.js';

const ROOM_CODE = /^[A-F0-9]{12}$/i;
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function dieIcon(sides: DiceSides): HTMLSpanElement {
  const glyph = h('span', { className: 'die-icon', ariaHidden: 'true' });
  glyph.style.maskImage = `url(/images/dice/d${sides}.svg)`;
  return glyph;
}

function inviteCode(input: string): string {
  const value = input.trim();
  const code = ROOM_CODE.test(value)
    ? value
    : (new URL(value, location.origin).searchParams.get('room') ?? '');
  if (!ROOM_CODE.test(code))
    throw new Error('Enter a 12-character room code or a Dice Goblinz invite.');
  return code.toUpperCase();
}

async function requestRoom(path: string, data?: Record<string, unknown>): Promise<Room> {
  const response = await fetch(`/api/rooms${path}`, {
    ...(data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {}),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.headers.get('content-type')?.startsWith('application/json')) {
    throw new Error('The shared dice service is unavailable.');
  }
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error);
  return payload as Room;
}

function showMessage(node: HTMLElement, message: string): void {
  node.textContent = message;
  node.hidden = !message;
}

export class DiceTable {
  #room: Room | null = null;
  #soloRolls: Roll[] = [];
  #roomOnline = false;
  #pendingRoom = false;
  #pendingRoll = false;
  #polling = false;
  #revision = 0;
  #lastRenderedId = '';

  #expression = required<HTMLInputElement>('dice-expression');
  #player = required<HTMLInputElement>('player-name');
  #picker = required('dice-picker');
  #roomDialog = required<HTMLDialogElement>('room-dialog');
  #roomMessage = required('room-message');
  #rollError = required('roll-error');
  #rollPending = required('roll-pending');

  #characterName: () => string;
  #onRollPending: (pending: boolean) => void;

  constructor(characterName: () => string, onRollPending: (pending: boolean) => void) {
    this.#characterName = characterName;
    this.#onRollPending = onRollPending;
    for (const sides of DICE_SIDES) {
      const die = h(
        'button',
        {
          type: 'button',
          className: 'die-button',
          title: `Select d${sides}`,
          onclick: () => {
            this.#expression.value = formatDice({ count: 1, sides, modifier: 0 });
            this.#syncDice();
          },
        },
        [dieIcon(sides), h('span', { textContent: `d${sides}` })]
      );
      die.dataset.sides = String(sides);
      this.#picker.append(die);
    }

    this.#expression.addEventListener('input', () => this.#syncDice());
    required('less-dice').addEventListener('click', () => this.#changeCount(-1));
    required('more-dice').addEventListener('click', () => this.#changeCount(1));
    required('roll-form').addEventListener('submit', event => {
      event.preventDefault();
      const formula = parseDice(this.#expression.value);
      if (formula) {
        void this.roll(formula);
      } else {
        showMessage(this.#rollError, 'Enter a roll like 1d20 or 2d6+3.');
        this.#expression.focus();
      }
    });

    for (const id of ['heading-rooms', 'room-options']) {
      required(id).addEventListener('click', () => this.#openDialog());
    }
    required('close-rooms').addEventListener('click', () => this.#roomDialog.close());
    required('clear-rolls').addEventListener('click', () => {
      this.#soloRolls = [];
      this.#renderHistory();
    });

    required('create-room-form').addEventListener('submit', event => {
      event.preventDefault();
      const name = required<HTMLInputElement>('new-room-name').value;
      void this.#connect(() => requestRoom('', { name }), true);
    });
    required('join-room-form').addEventListener('submit', event => {
      event.preventDefault();
      void this.#connect(() =>
        requestRoom(`/${inviteCode(required<HTMLInputElement>('join-room-value').value)}`)
      );
    });
    required('leave-room').addEventListener('click', () => {
      this.#revision++;
      this.#room = null;
      this.#setRoomUrl(null);
      this.#renderRoom();
      this.#roomDialog.close();
    });
    required('copy-invite').addEventListener('click', async () => {
      const invite = required<HTMLInputElement>('invite-link');
      try {
        await navigator.clipboard.writeText(invite.value);
        showMessage(this.#roomMessage, 'Invite link copied.');
      } catch {
        invite.focus();
        invite.select();
        showMessage(this.#roomMessage, 'Copy the selected link to share your room.');
      }
    });

    this.#syncDice();
    this.#renderRoom();
    const invited = new URLSearchParams(location.search).get('room');
    if (invited) {
      required<HTMLInputElement>('join-room-value').value = invited;
      void this.#connect(() => requestRoom(`/${inviteCode(invited)}`), false, true);
    }
    window.setInterval(() => void this.#poll(), 1800);
    document.addEventListener('visibilitychange', () => void this.#poll());
    window.addEventListener('online', () => void this.#poll());
    window.addEventListener('offline', () => {
      this.#roomOnline = false;
      this.#renderRoom();
    });
  }

  async roll(formula: DiceFormula, label = ''): Promise<void> {
    if (this.#pendingRoll || this.#pendingRoom) return;
    const id = crypto.randomUUID();
    const player = this.#player.value.trim() || this.#characterName() || 'Guest';
    const expression = formatDice(formula);
    showMessage(this.#rollError, '');
    if (!this.#room) {
      this.#soloRolls.unshift({
        ...rollDice(formula),
        id,
        expression,
        player,
        label,
        time: Date.now(),
      });
      this.#soloRolls.length = Math.min(this.#soloRolls.length, 50);
      this.#renderHistory();
      return;
    }

    this.#pendingRoll = true;
    this.#revision++;
    const code = this.#room.code;
    this.#syncRollAvailability();
    try {
      const updated = await requestRoom(`/${code}/rolls`, { id, expression, player, label });
      if (this.#room?.code === code) {
        this.#room = updated;
        this.#roomOnline = true;
        this.#renderRoom();
      }
    } catch (error) {
      if (this.#room?.code === code) {
        showMessage(
          this.#rollError,
          error instanceof TypeError ||
            (error instanceof DOMException && error.name === 'TimeoutError')
            ? 'Could not confirm the roll. Check the room history before rolling again.'
            : error instanceof Error
              ? error.message
              : 'The roll could not be sent.'
        );
      }
    } finally {
      this.#pendingRoll = false;
      this.#syncRollAvailability();
    }
  }

  #syncRollAvailability(): void {
    const pending = this.#pendingRoll || this.#pendingRoom;
    required<HTMLButtonElement>('roll-button').disabled = pending;
    showMessage(
      this.#rollPending,
      this.#pendingRoom
        ? 'Connecting to the room…'
        : this.#pendingRoll
          ? 'Waiting for the room roll…'
          : ''
    );
    this.#onRollPending(pending);
  }

  #openDialog(): void {
    showMessage(this.#roomMessage, '');
    this.#roomDialog.showModal();
  }

  async #connect(loadRoom: () => Promise<Room>, keepOpen = false, invited = false): Promise<void> {
    if (this.#pendingRoom) return;
    this.#pendingRoom = true;
    this.#revision++;
    for (const button of this.#roomDialog.querySelectorAll<HTMLButtonElement>(
      'button[type="submit"]'
    )) {
      button.disabled = true;
    }
    this.#syncRollAvailability();
    showMessage(this.#roomMessage, '');
    try {
      const room = await loadRoom();
      this.#room = room;
      this.#roomOnline = true;
      this.#setRoomUrl(room.code);
      this.#renderRoom();
      if (!keepOpen) this.#roomDialog.close();
    } catch (error) {
      if (invited && !this.#roomDialog.open) this.#openDialog();
      showMessage(
        this.#roomMessage,
        error instanceof TypeError
          ? 'Could not reach the shared dice service.'
          : error instanceof Error
            ? error.message
            : 'Could not connect to the room.'
      );
    } finally {
      this.#pendingRoom = false;
      for (const button of this.#roomDialog.querySelectorAll<HTMLButtonElement>(
        'button[type="submit"]'
      )) {
        button.disabled = false;
      }
      this.#syncRollAvailability();
    }
  }

  async #poll(): Promise<void> {
    if (!this.#room || this.#polling || this.#pendingRoll || this.#pendingRoom || document.hidden)
      return;
    const revision = this.#revision;
    this.#polling = true;
    try {
      const room = await requestRoom(`/${this.#room.code}`);
      if (this.#revision !== revision) return;
      this.#room = room;
      this.#roomOnline = true;
    } catch {
      if (this.#revision === revision) this.#roomOnline = false;
    } finally {
      this.#polling = false;
      if (this.#revision === revision) this.#renderRoom();
    }
  }

  #setRoomUrl(code: string | null): void {
    const url = new URL(location.href);
    if (code) url.searchParams.set('room', code);
    else url.searchParams.delete('room');
    history.replaceState(null, '', url);
  }

  #syncDice(): void {
    const formula = parseDice(this.#expression.value);
    for (const die of this.#picker.querySelectorAll('button')) {
      die.setAttribute('aria-pressed', String(Number(die.dataset.sides) === formula?.sides));
    }
    required<HTMLButtonElement>('less-dice').disabled = !formula || formula.count <= 1;
    required<HTMLButtonElement>('more-dice').disabled = !formula || formula.count >= 100;
    showMessage(this.#rollError, '');
  }

  #changeCount(delta: number): void {
    const formula = parseDice(this.#expression.value);
    if (!formula) return;
    this.#expression.value = formatDice({
      ...formula,
      count: Math.max(1, Math.min(100, formula.count + delta)),
    });
    this.#syncDice();
  }

  #renderRoom(): void {
    const room = this.#room;
    const status = required('room-status');
    status.textContent = room ? (this.#roomOnline ? 'Live room' : 'Disconnected') : 'Solo';
    status.classList.toggle('live', !!room && this.#roomOnline);
    required('room-name').textContent = room?.name ?? 'Personal tray';
    required('room-code').textContent = room
      ? `Code  ${room.code}`
      : 'Only you can see these rolls';
    required('room-options').textContent = room ? 'Invite' : 'Rooms';
    required('current-room').hidden = !room;
    required('room-forms').hidden = !!room;
    if (room) {
      required('invite-room-name').textContent = room.name;
      const link = new URL(location.origin);
      link.searchParams.set('room', room.code);
      link.hash = 'dice';
      const invite = required<HTMLInputElement>('invite-link');
      if (invite.value !== link.href) invite.value = link.href;
    }
    this.#renderHistory();
  }

  #renderHistory(): void {
    const rolls = this.#room?.rolls ?? this.#soloRolls;
    const latest = rolls[0];
    const fingerprint = `${this.#room?.code ?? 'solo'}/${latest?.id ?? ''}`;
    required('clear-rolls').hidden = !!this.#room || !latest;
    if (fingerprint === this.#lastRenderedId) return;
    this.#lastRenderedId = fingerprint;
    required('roll-result').textContent = latest ? String(latest.total) : '—';
    required('roll-detail').textContent = latest
      ? [latest.label, latest.expression, `[${latest.dice.join(', ')}]`].filter(Boolean).join(' · ')
      : 'Ready to roll';
    const stage = required('roll-stage');
    stage.classList.toggle('has-roll', !!latest);
    const stageDie = required('stage-die');
    const sides = latest ? parseDice(latest.expression)?.sides : 20;
    stageDie.replaceChildren(...(sides === undefined ? [] : [dieIcon(sides)]));
    if (latest && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.animate(
        [
          { opacity: 0.55, transform: 'translateY(2px)' },
          { opacity: 1, transform: 'none' },
        ],
        210
      );
    }
    const history = required('roll-history');
    if (!latest) {
      history.replaceChildren(
        h('div', { className: 'empty-history' }, [
          dieIcon(20),
          h('p', { textContent: 'No rolls yet' }),
        ])
      );
      return;
    }
    history.replaceChildren(
      h(
        'ol',
        { className: 'roll-list' },
        rolls.map(roll =>
          h('li', {}, [
            h('span', { className: 'roll-total', textContent: String(roll.total) }),
            h('div', { className: 'roll-summary' }, [
              h('strong', { textContent: roll.label || roll.expression }),
              h('small', {
                textContent: roll.label ? `${roll.player} · ${roll.expression}` : roll.player,
                title: `Dice: ${roll.dice.join(', ')}`,
              }),
            ]),
            h('time', {
              dateTime: new Date(roll.time).toISOString(),
              textContent: timeFormat.format(roll.time),
            }),
          ])
        )
      )
    );
  }
}
