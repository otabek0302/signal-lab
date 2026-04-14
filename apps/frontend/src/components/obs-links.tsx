import { ExternalLink } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface ObsItem {
  label: string;
  content: React.ReactNode;
}

const obsItems: ObsItem[] = [
  {
    label: 'Grafana Dashboard',
    content: (
      <a
        href="http://localhost:3200"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
      >
        http://localhost:3200
        <ExternalLink className="size-3.5 opacity-70" />
      </a>
    ),
  },
  {
    label: 'Prometheus Metrics',
    content: (
      <a
        href="http://localhost:3001/metrics"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
      >
        http://localhost:3001/metrics
        <ExternalLink className="size-3.5 opacity-70" />
      </a>
    ),
  },
  {
    label: 'Loki Query',
    content: (
      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">
        {'{app="backend"}'}
      </code>
    ),
  },
  {
    label: 'Sentry',
    content: (
      <p className="text-sm text-muted-foreground">
        Check your Sentry project dashboard
      </p>
    ),
  },
];

export function ObsLinks() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Observability</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {obsItems.map((item) => (
            <li key={item.label} className="flex flex-col gap-1">
              <span className="text-sm font-medium">{item.label}</span>
              {item.content}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
