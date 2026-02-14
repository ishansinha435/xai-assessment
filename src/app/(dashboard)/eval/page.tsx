import { createClient } from '@/lib/supabase/server';
import { EvalDashboard } from '@/components/eval/eval-dashboard';

export default async function EvalPage() {
  const supabase = await createClient();

  // Fetch test cases
  const { data: cases } = await supabase
    .from('eval_cases')
    .select('*')
    .order('created_at', { ascending: true });

  // Fetch eval results (with case info via join-like query)
  const { data: results } = await supabase
    .from('eval_results')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Model Evaluation</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Compare Grok model performance across test cases with metrics and failure analysis.
        </p>
      </div>

      <EvalDashboard
        initialCases={cases ?? []}
        initialResults={results ?? []}
      />
    </div>
  );
}
