import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAnalysis, deleteAnalysis } from '../api/analyses';
import Spinner from '../components/Spinner';
import ScoreRing from '../components/ScoreRing';

export default function AnalysisDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ['analysis', id],
    queryFn: () => getAnalysis(id),
  });

  const del = useMutation({
    mutationFn: () => deleteAnalysis(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['analyses'] });
      nav('/dashboard');
    },
  });

  if (isLoading) return <Spinner />;
  if (error)
    return (
      <div className="mx-auto max-w-3xl p-6 text-red-600">
        Analysis not found.
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <Link to="/dashboard" className="text-sm text-brand-600 hover:underline">
        ← Back to dashboard
      </Link>

      <div className="flex items-start justify-between rounded-xl bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-bold">{analysis.jobTitle}</h1>
          <p className="text-sm text-slate-500">
            {analysis.companyName || '—'} ·{' '}
            {new Date(analysis.createdAt).toLocaleDateString()}
          </p>
        </div>
        <ScoreRing score={analysis.matchScore} />
      </div>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold text-green-700">Matched skills</h2>
        <div className="flex flex-wrap gap-2">
          {analysis.matchedSkills.map((s) => (
            <span
              key={s}
              className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700"
            >
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold text-red-700">Missing skills</h2>
        <div className="flex flex-wrap gap-2">
          {analysis.missingSkills.map((s) => (
            <span
              key={s}
              className="rounded-full bg-red-50 px-3 py-1 text-sm text-red-700"
            >
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold">Suggestions</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          {analysis.suggestions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </section>

      <button
        onClick={() => del.mutate()}
        disabled={del.isPending}
        className="text-sm text-red-600 hover:underline disabled:opacity-50"
      >
        {del.isPending ? 'Deleting…' : 'Delete this analysis'}
      </button>
    </div>
  );
}