'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { runScenario } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

const scenarioSchema = z.object({
  type: z.enum([
    'success',
    'validation_error',
    'system_error',
    'slow_request',
    'teapot',
  ]),
  name: z.string().optional(),
});

type ScenarioFormValues = z.infer<typeof scenarioSchema>;

const SCENARIO_LABELS: Record<ScenarioFormValues['type'], string> = {
  success: 'Success',
  validation_error: 'Validation Error',
  system_error: 'System Error',
  slow_request: 'Slow Request',
  teapot: "I'm a Teapot (418)",
};

export function ScenarioForm() {
  const qc = useQueryClient();

  const { register, handleSubmit, setValue, watch, formState: { errors } } =
    useForm<ScenarioFormValues>({
      resolver: zodResolver(scenarioSchema),
      defaultValues: {
        type: 'success',
        name: '',
      },
    });

  const selectedType = watch('type');

  const mutation = useMutation({
    mutationFn: (data: ScenarioFormValues) =>
      runScenario({ type: data.type, name: data.name || undefined }),
    onSuccess: () => {
      toast.success('Scenario executed successfully');
      void qc.invalidateQueries({ queryKey: ['scenario-runs'] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
      void qc.invalidateQueries({ queryKey: ['scenario-runs'] });
    },
  });

  function onSubmit(data: ScenarioFormValues) {
    mutation.mutate(data);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Run Scenario</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor="scenario-type">
              Scenario Type
            </label>
            <Select
              value={selectedType}
              onValueChange={(value) =>
                setValue('type', value as ScenarioFormValues['type'])
              }
            >
              <SelectTrigger id="scenario-type" aria-invalid={!!errors.type}>
                <SelectValue placeholder="Select a scenario" />
              </SelectTrigger>
              <SelectContent>
                {(
                  Object.entries(SCENARIO_LABELS) as [
                    ScenarioFormValues['type'],
                    string,
                  ][]
                ).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-xs text-destructive">{errors.type.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor="scenario-name">
              Name{' '}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </label>
            <Input
              id="scenario-name"
              placeholder="e.g. my-test-run"
              {...register('name')}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="w-full sm:w-auto"
            size="lg"
          >
            {mutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            {mutation.isPending ? 'Running…' : 'Run Scenario'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
