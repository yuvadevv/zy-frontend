'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { StudentProfile, StudentAcademicRecord } from '../types';
import { useAuthSession } from '../../auth/hooks/useAuthSession';
import { studentService } from '../services/studentService';
import { useRouter } from 'next/navigation';
import { ProfileCompletionGate } from '../components/ProfileCompletionGate';

interface StudentContextType {
  profile: StudentProfile | null;
  academicRecord: StudentAcademicRecord | null;
  isLoading: boolean;
  isProfileCompleted: boolean;
  isAcademicModalOpen: boolean;
  openAcademicModal: (onSuccess?: () => void, copy?: { title?: string; subtitle?: string }) => void;
  closeAcademicModal: () => void;
  refreshProfile: () => Promise<void>;
}

const StudentContext = createContext<StudentContextType>({
  profile: null,
  academicRecord: null,
  isLoading: true,
  isProfileCompleted: false,
  isAcademicModalOpen: false,
  openAcademicModal: () => {},
  closeAcademicModal: () => {},
  refreshProfile: async () => {},
});

export const StudentProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading: authLoading } = useAuthSession();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [academicRecord, setAcademicRecord] = useState<StudentAcademicRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Global Academic Profile Modal state
  const isAcademicModalOpen = false;

  const fetchStudentData = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setAcademicRecord(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [fetchedProfile, fetchedRecord] = await Promise.all([
        studentService.getProfile(user.id),
        studentService.getAcademicRecord(user.id)
      ]);
      setProfile(fetchedProfile);
      setAcademicRecord(fetchedRecord);
    } catch (error: any) {
      console.error('Error fetching student data:', error.message || error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchStudentData();
    }
  }, [authLoading, fetchStudentData]);

  // Strict profile completion calculation: all required academic fields must exist
  const isProfileCompleted = Boolean(
    profile?.profile_completed &&
    academicRecord?.roll_number?.trim() &&
    academicRecord?.branch_id &&
    academicRecord?.block_id &&
    // faculty have no year / section
    (academicRecord?.user_type === 'faculty' || (academicRecord?.academic_year_id && academicRecord?.section_id))
  );

  const router = useRouter();
  // The profile form is a full page (/app/onboarding), not a popup. `onSuccess` is kept for old callers; after saving,
  // the student is sent back to the page they came from and continues there.
  const openAcademicModal = useCallback((_onSuccess?: () => void, _copy?: { title?: string; subtitle?: string }) => {
    const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/app/home';
    if (here.startsWith('/app/onboarding')) return;
    router.push(`/app/onboarding?next=${encodeURIComponent(here)}`);
  }, [router]);

  const closeAcademicModal = useCallback(() => {}, []);

  return (
    <StudentContext.Provider
      value={{
        profile,
        academicRecord,
        isLoading: isLoading || authLoading,
        isProfileCompleted,
        isAcademicModalOpen,
        openAcademicModal,
        closeAcademicModal,
        refreshProfile: fetchStudentData
      }}
    >
      {children}
      <ProfileCompletionGate />
    </StudentContext.Provider>
  );
};

export const useStudent = () => {
  const ctx = useContext(StudentContext);
  return {
    profile: ctx?.profile || null,
    academicRecord: ctx?.academicRecord || null,
    isLoading: ctx?.isLoading ?? false,
    isProfileCompleted: Boolean(ctx?.isProfileCompleted),
    isAcademicModalOpen: Boolean(ctx?.isAcademicModalOpen),
    openAcademicModal: typeof ctx?.openAcademicModal === 'function' ? ctx.openAcademicModal : () => {},
    closeAcademicModal: typeof ctx?.closeAcademicModal === 'function' ? ctx.closeAcademicModal : () => {},
    refreshProfile: typeof ctx?.refreshProfile === 'function' ? ctx.refreshProfile : async () => {},
  };
};
