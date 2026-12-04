import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listAnalyses } from '../api/analyses';
import Spinner from '../components/Spinner';

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['analyses', 1],
    queryFn: () => listAnalyses(1, 20),
  });

  if (isLoading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-4xl p-6 text-red-600">Failed to load analyses.</div>;

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Your analyses</h1>
          <p className="text-sm text-slate-500">
            {data?.total ?? 0} total analysis{data?.total === 1 ? '' : 'es'}
          </p>
        </div>
        <Link to="/new" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          + New analysis
        </Link>
      </div>
      {data?.items?.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-sm">
          <p className="mb-4 text-slate-600">No analyses yet.</p>
          <Link to="/new" className="inline-block rounded-md bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700">
            Run your first analysis
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {data.items.map((a) => (
            <li key={a.id}>
              <Link to={`/analyses/${a.id}`}
                className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm hover:shadow-md">
                <div>
                  <p className="font-medium">{a.jobTitle}</p>
                  <p className="text-sm text-slate-500">
                    {a.companyName || '—'} · {new Date(a.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${
                  a.matchScore >= 75 ? 'bg-green-100 text-green-700'
                  : a.matchScore >= 50 ? 'bg-amber-100 text-amber-700'
                  : 'bg-red-100 text-red-700'}`}>
                  {a.matchScore}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
