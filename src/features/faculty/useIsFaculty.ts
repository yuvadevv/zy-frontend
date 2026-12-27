'use client';

import { useStudent } from '@/features/student/providers/StudentProvider';

/** True when the signed-in person registered as faculty / staff instead of a student. */
export function useIsFaculty(): boolean {
  const { profile, academicRecord } = useStudent();
  return (academicRecord as any)?.user_type === 'faculty' || (profile as any)?.user_type === 'faculty';
}
