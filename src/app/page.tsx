'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '@/lib/supabase/SupabaseProvider';
import { safeExternalUrl } from '@/lib/assignments';
import type { ListAssignment } from '@/lib/assignments';
import SectionWrapper from '@/components/SectionWrapper';
import { Button } from '@/components/ui/button';
import { useAssignments } from './assignments/useAssignments';

const COMING_UP_LIMIT = 5;
const DUE_SOON_MS = 14 * 86_400_000;
const NO_FILTERS = { searchQuery: '', statusFilter: 'all', typeFilter: 'all', unitFilter: 'all' };
// Brand pink is under 4.5:1 on white at body size, so small links use the text colour + underline.
const TEXT_LINK = 'text-foreground underline decoration-brand underline-offset-4 hover:text-brand';

const relative = new Intl.RelativeTimeFormat('en-AU', { numeric: 'auto' });

/** "in 20 minutes", "in 5 hours", "tomorrow", "in 3 days" — days counted between local midnights. */
function dueIn(dueAt: string, now = Date.now()): string {
  const due = new Date(dueAt);
  const ms = due.getTime() - now;
  if (Math.abs(ms) < 3_600_000) return relative.format(Math.trunc(ms / 60_000), 'minute');
  if (Math.abs(ms) < 86_400_000 && due.getDate() === new Date(now).getDate()) {
    return relative.format(Math.round(ms / 3_600_000), 'hour');
  }
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return relative.format(Math.round((midnight(due) - midnight(new Date(now))) / 86_400_000), 'day');
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function TitleLink({ a, className = '' }: { a: ListAssignment; className?: string }) {
  const url = safeExternalUrl(a.url);
  if (!url) return <span className={className}>{a.title}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-brand ${className}`}
    >
      {a.title}
    </a>
  );
}

function ComingUpRow({ a, now }: { a: ListAssignment; now: number }) {
  return (
    <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4">
      <span className="text-sm text-muted-foreground sm:w-24 sm:shrink-0 sm:truncate" title={a.unitCode}>
        {a.unitCode}
      </span>
      <TitleLink a={a} className="min-w-0 flex-1 font-medium text-foreground" />
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
        {a.dueLabel} · <span className="font-medium text-foreground">{a.dueAt ? dueIn(a.dueAt, now) : ''}</span>
      </span>
    </li>
  );
}

/** Re-render relative times when the tab comes back into view and once a minute. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

export default function Dashboard() {
  const { session } = useSession();
  const { assignments, allSorted, loading, error, hasInitiallyLoaded, refresh } =
    useAssignments(NO_FILTERS);
  const now = useNow();

  const { next, comingUp, latestDue, unitCount, dueSoonCount } = useMemo(() => {
    const future = allSorted.filter((a) => a.dueAt && new Date(a.dueAt).getTime() >= now);
    const past = allSorted.filter((a) => a.dueAt && new Date(a.dueAt).getTime() < now);
    return {
      next: future[0] ?? null,
      comingUp: future.slice(1, COMING_UP_LIMIT + 1),
      latestDue: past.at(-1) ?? null,
      dueSoonCount: future.filter((a) => new Date(a.dueAt!).getTime() <= now + DUE_SOON_MS).length,
      unitCount: new Set(assignments.map((a) => a.unitCode).filter((c) => c !== 'N/A')).size,
    };
  }, [allSorted, assignments, now]);

  const h1 = 'text-4xl sm:text-5xl font-bold tracking-tight text-foreground';

  let body: React.ReactNode;
  // Also covers the first signed-in fetch after a signed-out pass, so "No assignments yet" never flashes.
  if (!hasInitiallyLoaded || (loading && assignments.length === 0 && !error && session)) {
    body = (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading your deadlines…</span>
        <div className="h-12 w-2/3 rounded bg-muted/50 motion-safe:animate-pulse" />
        <div className="h-6 w-1/2 rounded bg-muted/50 motion-safe:animate-pulse" />
      </div>
    );
  } else if (!session) {
    body = (
      <>
        <h1 className={`${h1} mb-4`}>Your deadlines, in one place</h1>
        <p className="text-lg text-muted-foreground">
          <Link href="/auth/sign-in" className={TEXT_LINK}>
            Sign in
          </Link>{' '}
          to see what&apos;s due next across your Canvas units.
        </p>
      </>
    );
  } else if (error && assignments.length === 0) {
    body = (
      <div role="alert" className="space-y-4">
        <h1 className={h1}>Couldn&apos;t load your deadlines</h1>
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" onClick={refresh} disabled={loading}>
          {loading ? 'Trying…' : 'Try again'}
        </Button>
      </div>
    );
  } else {
    const soonLine = `${dueSoonCount === 0 ? 'Nothing' : dueSoonCount} due in the next 14 days.`;
    body = (
      <>
        {next ? (
          <>
            <p className="text-sm font-medium text-muted-foreground mb-2">Next up · {next.unitCode}</p>
            <h1 className={`${h1} mb-3 break-words text-balance`}>
              <TitleLink a={next} />
            </h1>
            {/* 30px semibold: large text, so brand pink meets the 3:1 contrast rule. */}
            <p className="text-3xl font-semibold text-brand">Due {dueIn(next.dueAt!, now)}</p>
            <p className="mt-1 text-muted-foreground tabular-nums">
              {next.dueLabel}. {soonLine}
            </p>
          </>
        ) : (
          <>
            <h1 className={`${h1} mb-4`}>Nothing due in the next 14 days</h1>
            {assignments.length === 0 ? (
              <p className="text-lg text-muted-foreground">
                No assignments yet.{' '}
                <Link href="/assignments" className={TEXT_LINK}>
                  Sync from Canvas
                </Link>{' '}
                to bring them in.
              </p>
            ) : (
              <p className="text-lg text-muted-foreground">
                None of your {plural(assignments.length, 'assignment')} has a due date ahead
                {latestDue ? `; the most recent was due ${latestDue.dueLabel}` : ''}. If you&apos;re in a
                new teaching period,{' '}
                <Link href="/assignments" className={TEXT_LINK}>
                  sync from Canvas
                </Link>
                .
              </p>
            )}
          </>
        )}

        {comingUp.length > 0 && (
          <section className="mt-12" aria-labelledby="coming-up">
            <h2 id="coming-up" className="text-xl font-semibold text-foreground">
              After that
            </h2>
            <ol className="mt-2 divide-y divide-border">
              {comingUp.map((a) => (
                <ComingUpRow key={a.id} a={a} now={now} />
              ))}
            </ol>
          </section>
        )}

        <p className="mt-12 text-sm text-muted-foreground">
          {plural(assignments.length, 'assignment')} from {plural(unitCount, 'unit')}.{' '}
          <Link href="/assignments" className={TEXT_LINK}>
            View all assignments
          </Link>
        </p>
      </>
    );
  }

  return (
    <main className="relative">
      <SectionWrapper className="overflow-hidden">
        {/* pb-24 keeps the last line clear of the floating theme button on phones. */}
        <div className="relative z-20 mx-auto max-w-3xl px-6 pb-24">{body}</div>
      </SectionWrapper>
    </main>
  );
}
