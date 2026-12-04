import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createAnalysis } from '../api/analyses';

export default function NewAnalysis() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState({ jobTitle: '', companyName: '', jobDescription: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: createAnalysis,
    onSuccess: (analysis) => {
      qc.invalidateQueries({ queryKey: ['analyses'] });
      nav(`/analyses/${analysis.id}`);
    },
    onError: (err) => setError(err.response?.data?.message || 'Analysis failed'),
  });

  const onSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!file) return setError('Please select a PDF resume');
    const fd = new FormData();
    fd.append('resume', file);
    fd.append('jobTitle', form.jobTitle);
    fd.append('companyName', form.companyName);
    fd.append('jobDescription', form.jobDescription);
    mutation.mutate(fd);
  };

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-1 text-2xl font-bold">New analysis</h1>
      <p className="mb-6 text-sm text-slate-500">Upload your resume PDF and paste the job description</p>
      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</div>}
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium">Resume (PDF)</label>
          <input type="file" accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Job title</label>
          <input required
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-brand-500 focus:outline-none"
            value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Company (optional)</label>
          <input
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-brand-500 focus:outline-none"
            value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Job description</label>
          <textarea rows={6} required
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-brand-500 focus:outline-none"
            value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} />
        </div>
        <button disabled={mutation.isPending}
          className="w-full rounded-md bg-brand-600 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-50">
          {mutation.isPending ? 'Analyzing…' : 'Analyze'}
        </button>
      </form>
    </div>
  );
}
