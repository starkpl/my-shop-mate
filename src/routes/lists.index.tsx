import { createFileRoute } from '@tanstack/react-router';
import { HistoryPage } from '../components/HistoryPage/HistoryPage';

export const Route = createFileRoute('/lists/')({
  component: HistoryPage,
});
