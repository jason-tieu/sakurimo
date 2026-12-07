/**
 * Single mapper from API assignment row to UI model. All missing fields → "N/A".
 */
import type { ApiAssignment } from './types';
import type { ListAssignment } from './types';

const NA = 'N/A';

export function mapDbAssignmentToUiModel(row: ApiAssignment): ListAssignment {
  const unitCode = row.unitCode != null && row.unitCode !== '' ? row.unitCode : NA;
  const title = row.title != null && row.title !== '' ? row.title : NA;
  const type = row.type != null && row.type !== '' ? row.type : 'assignment';
  const status = row.status != null && row.status !== '' ? row.status : 'published';
  const description = row.description != null && row.description !== '' ? row.description : NA;
  const dueAtFormatted = row.dueAtFormatted != null && row.dueAtFormatted !== '' ? row.dueAtFormatted : NA;
  const dueLabel = dueAtFormatted;
  const statusLabel = status ? status.replace(/_/g, ' ').toUpperCase() : NA;
  const gradeLabel =
    row.grade != null && row.maxGrade != null
      ? `${row.grade}/${row.maxGrade}`
      : NA;

  return {
    id: row.id,
    unitId: row.unitId,
    unitCode,
    title,
    type,
    status,
    description,
    dueAt: row.dueAt ?? null,
    dueAtFormatted,
    dueLabel,
    gradeLabel,
    statusLabel,
    grade: row.grade ?? null,
    maxGrade: row.maxGrade ?? null,
    weight: row.weight ?? null,
    url: row.url ?? null,
  };
}
