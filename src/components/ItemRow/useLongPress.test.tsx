import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLongPress } from './useLongPress';

type PressableProps = { onLongPress: (pointerType: string) => void };

/**
 * A label around a checkbox, like an item row: a tap ticks, a long press calls `onLongPress`, and
 * the click after a long press is cancelled.
 */
function Pressable({ onLongPress }: PressableProps) {
  const { handlers, swallowClick } = useLongPress(onLongPress);
  return (
    <label
      {...handlers}
      onClick={(event) => {
        if (swallowClick()) event.preventDefault();
      }}
    >
      <input type="checkbox" />
      <span>Milk</span>
    </label>
  );
}

describe('useLongPress', () => {
  let onLongPress: ReturnType<typeof vi.fn<(pointerType: string) => void>>;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    onLongPress = vi.fn<(pointerType: string) => void>();
    render(<Pressable onLongPress={onLongPress} />);
    // See the timer note in AGENTS.md: user-event advances fake timers only when it sees Jest.
    vi.stubGlobal('jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const name = () => screen.getByText('Milk');
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('fires after the pointer stays down for 500 ms, with the pointer type', async () => {
    await user.pointer({ keys: '[MouseLeft>]', target: name() });
    await wait(499);
    expect(onLongPress).not.toHaveBeenCalled();

    await wait(1);
    expect(onLongPress).toHaveBeenCalledExactlyOnceWith('mouse');
  });

  it('passes "touch" for a finger', async () => {
    await user.pointer({ keys: '[TouchA>]', target: name() });
    await wait(500);
    expect(onLongPress).toHaveBeenCalledExactlyOnceWith('touch');
  });

  it('a release before 500 ms cancels it, and the tap still ticks', async () => {
    await user.pointer({ keys: '[MouseLeft>]', target: name() });
    await wait(400);
    await user.pointer({ keys: '[/MouseLeft]', target: name() });
    await wait(1000);

    expect(onLongPress).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('moving more than 10 px cancels it (scrolling)', async () => {
    await user.pointer([
      { keys: '[TouchA>]', target: name(), coords: { clientX: 50, clientY: 50 } },
      { pointerName: 'TouchA', target: name(), coords: { clientX: 50, clientY: 61 } },
    ]);
    await wait(1000);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it('a small wobble of up to 10 px does not cancel it', async () => {
    await user.pointer([
      { keys: '[TouchA>]', target: name(), coords: { clientX: 50, clientY: 50 } },
      { pointerName: 'TouchA', target: name(), coords: { clientX: 56, clientY: 58 } },
    ]);
    await wait(500);
    expect(onLongPress).toHaveBeenCalledOnce();
  });

  it('pointercancel cancels it (the browser took over to scroll)', async () => {
    await user.pointer({ keys: '[TouchA>]', target: name() });
    fireEvent.pointerCancel(name());
    await wait(1000);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it('swallows the click that follows a long press, but not the next tap', async () => {
    await user.pointer({ keys: '[MouseLeft>]', target: name() });
    await wait(500);
    await user.pointer({ keys: '[/MouseLeft]', target: name() });
    expect(screen.getByRole('checkbox')).not.toBeChecked();

    await user.click(name());
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('ignores the secondary mouse button and blocks the context menu', async () => {
    await user.pointer({ keys: '[MouseRight>]', target: name() });
    await wait(1000);
    expect(onLongPress).not.toHaveBeenCalled();
    // `fireEvent` returns false when the event was cancelled.
    expect(fireEvent.contextMenu(name())).toBe(false);
  });
});
