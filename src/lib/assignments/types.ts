/**
 * API response shape from GET /api/assignments (one item).
 */
export interface ApiAssignment {
  id: string;
  unitId: string;
  unitCode?: string;
  title: string | null;
  type: string | null;
  status: string | null;
  description?: string | null;
  dueAt: string | null;
  dueAtFormatted: string | null;
  grade: number | null;
  maxGrade: number | null;
  weight: number | null;
  url?: string | null;
}

/**
 * UI model for assignment (card and row). All display fields use N/A when missing.
 */
export interface ListAssignment {
  id: string;
  unitId: string;
  unitCode: string;
  title: string;
  type: string;
  status: string;
  description: string;
  dueAt: string | null;
  dueAtFormatted: string;
  dueLabel: string;
  gradeLabel: string;
  statusLabel: string;
  grade: number | null;
  maxGrade: number | null;
  weight: number | null;
  url: string | null;
}
