import { workerClient } from '../../../lib/api/workerClient';
import { StudentProfile, StudentAcademicRecord } from '../types';

// The app asks for "my profile" from three places at start-up (profile, academic record, profile gate). Share one request
// between them (and reuse the answer for a few seconds) instead of hitting the server three times. A save clears it.
let meInflight: Promise<any> | null = null;
let meData: any = null;
let meAt = 0;
export function fetchMe(): Promise<any> {
  if (meData && Date.now() - meAt < 4000) return Promise.resolve(meData);
  if (meInflight) return meInflight;
  meInflight = workerClient.fetch('/api/students/me')
    .then((d: any) => { meData = d; meAt = Date.now(); return d; })
    .finally(() => { meInflight = null; });
  return meInflight;
}
export function resetMeCache() { meData = null; meAt = 0; }

export const studentService = {
  getProfile: async (userId: string): Promise<StudentProfile | null> => {
    try {
      const data = await fetchMe();
      const s = data?.student || data?.data?.student;
      if (!s) {
        if (typeof document !== 'undefined') {
          document.cookie = 'bl_profile_completed=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        }
        return null;
      }
      
      const isCompleted = Boolean(s.academic_profile_completed);
      if (typeof document !== 'undefined') {
        if (isCompleted) {
          document.cookie = 'bl_profile_completed=true; path=/; max-age=2592000; SameSite=Lax';
        } else {
          document.cookie = 'bl_profile_completed=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        }
      }

      return {
        user_id: s.id || userId,
        full_name: s.name || '',
        search_name: (s.name || '').toLowerCase(),
        email: s.email || '',
        phone_number: s.phone || '',
        avatar_path: s.avatar_url || null,
        profile_completed: isCompleted,
        profile_completion_percentage: isCompleted ? 100 : 40,
        delivery_notes: s.delivery_notes || '',
        created_at: s.created_at,
        updated_at: s.updated_at,
      };
    } catch (error: any) {
      if (error?.message?.toLowerCase().includes('not found')) {
        if (typeof document !== 'undefined') {
          document.cookie = 'bl_profile_completed=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        }
        return null;
      }

      // Resilient fallback: read available basic Google account identity only
      try {
        const { SessionManager } = await import('@/utils/SessionManager');
        const user = SessionManager.getUser();
        if (user) {
          const rawName = user.user_metadata?.full_name || user.user_metadata?.name || user.name || (user.email ? user.email.split('@')[0] : '');
          const phone = user.user_metadata?.phone || user.phone || '';
          const avatar = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
          return {
            user_id: user.id || userId,
            full_name: rawName,
            search_name: rawName.toLowerCase(),
            email: user.email || '',
            phone_number: phone,
            avatar_path: avatar,
            profile_completed: false, // Never mark complete via client fallback
            profile_completion_percentage: 20,
            delivery_notes: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
        }
      } catch (fallbackErr) {
        console.warn('Student profile fallback error:', fallbackErr);
      }
      return null;
    }
  },

  getAcademicRecord: async (userId: string): Promise<StudentAcademicRecord | null> => {
    try {
      const data = await fetchMe();
      const s = data?.student || data?.data?.student;
      if (!s || !s.roll_number) {
        return null;
      }
      return {
        student_id: s.id || userId,
        user_type: s.user_type === 'faculty' ? 'faculty' : 'student',
        roll_number: s.roll_number,
        college_id: s.college_id || 'COL-001',
        department_id: s.department_id || '',
        branch_id: s.branch_id || '',
        academic_year_id: s.study_year_id || s.year || '',
        semester_id: s.semester_id || s.semester || 's_1',
        section_id: s.section || '',
        block_id: s.block_id || '',
        colleges: s.college_name ? { id: s.college_id, name: s.college_name } : { id: 'COL-001', name: 'RAMACHANDRA COLLEGE OF ENGINEERING' },
        branches: s.branch_name ? { id: s.branch_id, department_id: '', name: s.branch_name } : undefined,
        academic_years: s.year_label ? { id: s.year, name: s.year_label } : undefined,
        sections: s.section ? { id: s.section, semester_id: '', name: s.section_name || s.section } : undefined,
        blocks: s.block_name ? { id: s.block_id, name: s.block_name } : undefined,
      };
    } catch {
      return null;
    }
  },

  saveCompleteAcademicProfile: async (payload: {
    name?: string;
    phone?: string;
    email?: string;
    avatar_url?: string | null;
    roll_number: string;
    college_id?: string;
    branch_id: string;
    study_year_id?: string;
    semester_id?: string;
    section?: string;
    block_id?: string;
    user_type?: 'student' | 'faculty';
    referral_code?: string;
  }) => {
    resetMeCache();
    const data = await workerClient.fetch('/api/students/me', {
      method: 'PUT',
      body: JSON.stringify({
        ...payload,
        college_id: payload.college_id || 'COL-001',
        roll_number: payload.roll_number.trim().toUpperCase(),
      })
    });
    const student = data?.student || data?.data?.student;
    if (student) (student as any).__referral = data?.referral || data?.data?.referral || null;
    return student;
  },

  updateProfile: async (userId: string, updates: Partial<StudentProfile>) => {
    resetMeCache();
    const data = await workerClient.fetch('/api/students/me', {
      method: 'PUT',
      body: JSON.stringify({
        name: updates.full_name,
        phone: updates.phone_number,
        email: updates.email
      })
    });
    return data?.student;
  },

  updateAcademicRecord: async (userId: string, updates: Partial<StudentAcademicRecord>) => {
    resetMeCache();
    const data = await workerClient.fetch('/api/students/me', {
      method: 'PUT',
      body: JSON.stringify({
        roll_number: updates.roll_number,
        college_id: updates.college_id,
        branch_id: updates.branch_id,
        study_year_id: updates.academic_year_id,
        semester_id: updates.semester_id,
        section: updates.section_id,
        block_id: updates.block_id,
      })
    });
    return data?.student;
  },

  uploadAvatar: async (_userId: string, file: File): Promise<string> => {
    return URL.createObjectURL(file);
  }
};
