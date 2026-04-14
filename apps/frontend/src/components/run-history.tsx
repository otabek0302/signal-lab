'use client';

import { useQuery } from '@tanstack/react-query';
import { getScenarioRuns, type ScenarioRun } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const STATUS_CLASSES: Record<string, string> = {
  success:
    'border-transparent bg-green-500/20 text-green-400 dark:bg-green-500/30 dark:text-green-300',
  validation_error:
    'border-transparent bg-yellow-500/20 text-yellow-500 dark:bg-yellow-500/30 dark:text-yellow-300',
  system_error:
    'border-transparent bg-red-500/20 text-red-500 dark:bg-red-500/30 dark:text-red-300',
  slow_request:
    'border-transparent bg-orange-500/20 text-orange-500 dark:bg-orange-500/30 dark:text-orange-300',
  teapot:
    'border-transparent bg-purple-500/20 text-purple-500 dark:bg-purple-500/30 dark:text-purple-300',
};

function statusClass(status: string): string {
  return STATUS_CLASSES[status] ?? 'border-transparent bg-muted text-muted-foreground';
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function RunRow({ run }: { run: ScenarioRun }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg px-3 py-2.5 text-sm odd:bg-muted/40">
      <span className="flex-1 font-medium truncate">{run.type}</span>
      <Badge className={cn('shrink-0', statusClass(run.status))}>
        {run.status}
      </Badge>
      <span className="shrink-0 text-muted-foreground tabular-nums">
        {run.duration !== null ? `${run.duration} ms` : '—'}
      </span>
      <span className="shrink-0 text-muted-foreground text-xs">
        {formatTimestamp(run.createdAt)}
      </span>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="flex flex-col gap-1">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  );
}

export function RunHistory() {
  const { data, isLoading } = useQuery({
    queryKey: ['scenario-runs'],
    queryFn: getScenarioRuns,
  });

  const runs = data?.slice(0, 20) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Run History</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <SkeletonRows />
        ) : runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No runs yet. Run a scenario above.
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            {runs.map((run) => (
              <RunRow key={run.id} run={run} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
