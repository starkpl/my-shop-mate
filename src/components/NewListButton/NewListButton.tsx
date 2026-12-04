import { useNavigate } from '@tanstack/react-router';
import { startTodayList } from '../../data/lists';
import styles from './NewListButton.module.css';

type NewListButtonProps = {
  /** `primary`: the big accent button (empty state). `outline`: the small header button. */
  variant: 'primary' | 'outline';
  label?: string;
  /** Replace the current history entry instead of adding one (used on `/`, see EmptyState). */
  replace?: boolean;
};

/**
 * "New list" (R1, R2): opens today's list, creating it first if it doesn't exist yet.
 * If today's list already exists, nothing is created; it just navigates there.
 */
export function NewListButton({
  variant,
  label = 'New list',
  replace = false,
}: NewListButtonProps) {
  // useNavigate gives imperative navigation, like Angular's Router.navigate().
  const navigate = useNavigate();

  async function handleClick() {
    const listId = await startTodayList();
    // Typed: `to` must be a real route and `params` must match its `$listId` segment.
    await navigate({ to: '/lists/$listId', params: { listId }, replace });
  }

  return (
    <button type="button" className={styles[variant]} onClick={handleClick}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      {label}
    </button>
  );
}
