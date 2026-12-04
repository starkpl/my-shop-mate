import { createFileRoute } from '@tanstack/react-router';
import { HomePlaceholder } from '../components/HomePlaceholder/HomePlaceholder';

export const Route = createFileRoute('/')({
  component: HomePlaceholder,
});
