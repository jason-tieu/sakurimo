/** Badge classes per assignment status. Covers Canvas workflow states and manual statuses. */
const STATUS_CLASSES: Record<string, string> = {
  published: 'text-blue-500 bg-blue-500/10',
  unpublished: 'text-muted-foreground bg-muted/10',
  todo: 'text-yellow-500 bg-yellow-500/10',
  in_progress: 'text-blue-500 bg-blue-500/10',
  submitted: 'text-green-500 bg-green-500/10',
  graded: 'text-purple-500 bg-purple-500/10',
  late: 'text-red-500 bg-red-500/10',
};

const TYPE_CLASSES: Record<string, string> = {
  assignment: 'text-blue-500',
  quiz: 'text-orange-500',
  project: 'text-purple-500',
  lab: 'text-green-500',
  essay: 'text-pink-500',
  presentation: 'text-indigo-500',
};

export function getStatusColor(status: string): string {
  return STATUS_CLASSES[status] ?? 'text-muted-foreground bg-muted/10';
}

export function getTypeColor(type: string): string {
  return TYPE_CLASSES[type] ?? 'text-muted-foreground';
}

/** Returns the URL only if it is http(s); Canvas data is external, so never render other schemes as links. */
export function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}
