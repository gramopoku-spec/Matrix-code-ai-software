import { useState } from 'react';
import type { PlanTier } from '../types';
import { calculateCreditsRemaining } from '../lib/builderUtils';

interface PricingViewProps {
  activePlan: PlanTier;
  creditsUsed: number;
  creditsLimit: number;
  onStartBuilding: () => void;
}

const PLANS: {
  id: PlanTier;
  name: string;
  audience: string;
  monthly: number;
  annual: number;
  credits: string;
  projects: string;
  history: string;
  exportType: string;
}[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For solo builders exploring ideas',
    monthly: 0,
    annual: 0,
    credits: '50 generations / month',
    projects: '10 saved projects',
    history: '10 version snapshots / project',
    exportType: 'Standalone HTML export',
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'For product designers and indie founders',
    monthly: 24,
    annual: 19,
    credits: '500 generations / month',
    projects: 'Unlimited saved projects',
    history: '50 version snapshots / project',
    exportType: 'HTML + clean source files',
  },
  {
    id: 'team',
    name: 'Team',
    audience: 'For growing engineering & design teams',
    monthly: 69,
    annual: 55,
    credits: '2,000 shared generations / month',
    projects: 'Unlimited shared projects',
    history: 'Unlimited snapshot history',
    exportType: 'Priority queue & team library',
  },
];

const MATRIX_ROWS = [
  { feature: 'Monthly build credits', starter: '50', pro: '500', team: '2,000' },
  { feature: 'Cloud project sync', starter: 'Included', pro: 'Included', team: 'Included' },
  { feature: 'Live sandboxed preview', starter: 'Desktop, Tablet, Mobile', pro: 'Desktop, Tablet, Mobile', team: 'Desktop, Tablet, Mobile' },
  { feature: 'Direct code editing', starter: 'Included', pro: 'Included', team: 'Included' },
  { feature: 'Version snapshots', starter: '10 per project', pro: '50 per project', team: 'Unlimited' },
  { feature: 'Shared team workspaces', starter: '—', pro: '—', team: 'Up to 10 seats' },
];

export function PricingView({
  activePlan,
  creditsUsed,
  creditsLimit,
  onStartBuilding,
}: PricingViewProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const remaining = calculateCreditsRemaining(creditsUsed, creditsLimit);
  const pct = creditsLimit > 0 ? Math.min(100, Math.round((creditsUsed / creditsLimit) * 100)) : 0;

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 pb-20">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 [text-wrap:balance]">
          Clear credits for every stage of building.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
          Start free with 50 build credits included. Track your usage live below.
        </p>

        <div className="mt-6 inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              billing === 'monthly'
                ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              billing === 'annual'
                ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Annual (save 20%)
          </button>
        </div>
      </div>

      {/* Live Usage Meter */}
      <section className="mx-auto mt-8 max-w-3xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div>
            <span className="font-medium text-zinc-950 dark:text-zinc-50">
              Current workspace plan: {activePlan.charAt(0).toUpperCase() + activePlan.slice(1)}
            </span>
          </div>
          <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
            {remaining} remaining of {creditsLimit} credits
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Plan Cards */}
      <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
        {PLANS.map((plan) => {
          const price = billing === 'annual' ? plan.annual : plan.monthly;
          const isCurrent = plan.id === activePlan;
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-xl border p-6 bg-white dark:bg-[#13161B] ${
                plan.id === 'pro'
                  ? 'border-emerald-600 dark:border-emerald-500'
                  : 'border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                {plan.name}
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{plan.audience}</p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                  ${price}
                </span>
                <span className="text-sm text-zinc-500 dark:text-zinc-400">/ month</span>
              </div>
              <dl className="mt-6 flex-1 space-y-2.5 border-t border-zinc-100 dark:border-zinc-800 pt-5 text-sm text-zinc-700 dark:text-zinc-300">
                <div>{plan.credits}</div>
                <div>{plan.projects}</div>
                <div>{plan.history}</div>
                <div>{plan.exportType}</div>
              </dl>
              <button
                type="button"
                onClick={onStartBuilding}
                className={`mt-6 w-full rounded-lg py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {isCurrent ? 'Continue building' : 'Open workspace'}
              </button>
            </div>
          );
        })}
      </section>

      {/* Comparison Matrix */}
      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-zinc-950 dark:text-zinc-50 mb-4">
          Plan Comparison
        </h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B]">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                <th className="py-3.5 px-4 font-medium">Capability</th>
                <th className="py-3.5 px-4 font-medium">Starter</th>
                <th className="py-3.5 px-4 font-medium">Pro</th>
                <th className="py-3.5 px-4 font-medium">Team</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="border-b border-zinc-100 dark:border-zinc-800/80 last:border-b-0"
                >
                  <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100">
                    {row.feature}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 tabular-nums">
                    {row.starter}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 tabular-nums">
                    {row.pro}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 tabular-nums">
                    {row.team}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
