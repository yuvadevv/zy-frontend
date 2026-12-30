'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle2, GraduationCap, Hash, Loader2, MapPin, Phone, User, Building2, Mail, ShieldCheck, Gift, BriefcaseBusiness, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authService } from '@/features/auth/services/authService';
import { workerClient } from '@/lib/api/workerClient';
import { studentService } from '../services/studentService';
import { academicService, AcademicOptions } from '../services/academicService';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { skipProfileForNow } from './ProfileCompletionGate';

const FALLBACK_BRANCHES = [
  { id: 'b_cse', name: 'Computer Science Engineering (CSE)' },
  { id: 'b_aiml', name: 'Artificial Intelligence & Machine Learning (AIML)' },
  { id: 'ccfd4597-817d-412a-8b54-57c53804272b', name: 'Artificial Intelligence & Data Science (AIDS)' },
  { id: 'c41e487f-ef74-4b07-b477-c12c173068bb', name: 'Internet Of Things (IOT)' },
  { id: 'dadcab5b-fe8f-4f3b-9de3-e85cbb7dec11', name: 'Cyber Security (CS)' },
  { id: 'b_ece', name: 'Electronics & Communication (ECE)' },
  { id: 'b_eee', name: 'Electrical & Electronics (EEE)' },
  { id: 'b_mech', name: 'Mechanical Engineering (MECH)' },
  { id: 'b_civil', name: 'Civil Engineering (CIVIL)' },
  { id: 'd247fd39-9c07-4266-a828-5a74952d6512', name: 'Bachelor of Business Administration (BBA)' },
];

type Errors = Partial<Record<'name' | 'phone' | 'roll' | 'branch' | 'ref', string>>;

const inputCls = (bad: boolean) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold text-gray-900 bg-white focus:outline-none focus:ring-2 transition-colors ${
    bad ? 'border-rose-400 focus:ring-rose-200' : 'border-gray-200 focus:border-[#FF6B00] focus:ring-[#FF6B00]/20'
  }`;

function Field({ label, icon, error, hint, children }: { label: string; icon: React.ReactNode; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-600 mb-1.5">
        <span className="text-gray-400">{icon}</span>{label}
      </label>
      {children}
      {error ? <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p> : hint ? <p className="mt-1.5 text-[11px] text-gray-500">{hint}</p> : null}
    </div>
  );
}

/** Full-page "complete your profile" form. Saves everything in one step, then calls onSaved. */
export function ProfileCompletionForm({ onSaved, nextPath }: { onSaved: () => void | Promise<void>; nextPath?: string }) {
  const { user } = useAuthSession();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeId, setCollegeId] = useState('COL-001');
  const [collegeName, setCollegeName] = useState('Ramachandra College of Engineering');
  const [branchId, setBranchId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [userType, setUserType] = useState<'student' | 'faculty'>('student');
  const [refCode, setRefCode] = useState('');
  const [showRef, setShowRef] = useState(false);
  const isFaculty = userType === 'faculty';
  const [options, setOptions] = useState<AcademicOptions | null>(null);
    const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Invite code carried over from a referral link / the sign-up page
  useEffect(() => {
    try {
      const stored = localStorage.getItem('bl_referral_code') || document.cookie.match(/(?:^|;\s*)bl_referral_code=([^;]+)/)?.[1] || '';
      if (stored) { setRefCode(decodeURIComponent(stored).toUpperCase()); setShowRef(true); }
    } catch {}
  }, []);

  // 1) Instant: name (and mobile, if Google gives one) come straight from the Google sign-in, no network.
  useEffect(() => {
    if (!user?.id) return;
    const meta = (user as any)?.user_metadata || {};
    setFullName((p) => p || meta.full_name || meta.name || (user as any)?.name || '');
    setPhone((p) => p || String(meta.phone || (user as any)?.phone || '').replace(/\D/g, '').slice(-10));
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2) Background: branch list + anything already saved on the server. The form is usable while this runs.
  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    (async () => {
      const [opts, student, record] = await Promise.all([
        academicService.getAllOptions().catch(() => null),
        studentService.getProfile(user.id).catch(() => null),
        studentService.getAcademicRecord(user.id).catch(() => null),
      ]);
      if (!alive) return;
      if (opts) {
        setOptions(opts);
        if (opts.colleges?.[0]) { setCollegeId(opts.colleges[0].id); setCollegeName(opts.colleges[0].name); }
      }
      if ((student as any)?.user_type === 'faculty') setUserType('faculty');
      if (student?.full_name) setFullName((p) => p || student.full_name);
      if (student?.phone_number) setPhone((p) => p || String(student.phone_number).replace(/\D/g, '').slice(-10));
      if (record?.roll_number) setRollNumber((p) => p || record.roll_number);
      if (record?.branch_id) setBranchId((p) => p || record.branch_id);
    })();
    return () => { alive = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const branches = options?.branches?.length ? options.branches : FALLBACK_BRANCHES;

  const totalFields = 4;
  const filled = useMemo(
    () => [fullName.trim().length >= 2, phone.length === 10, rollNumber.trim().length >= 5, branchId].filter(Boolean).length,
    [fullName, phone, rollNumber, branchId]
  );

  const validate = (): Errors => {
    const e: Errors = {};
    if (fullName.trim().length < 2) e.name = 'Enter your full name';
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = 'Enter a valid 10-digit mobile number';
    if (!/^[A-Z0-9][A-Z0-9\-_/.]{4,19}$/.test(rollNumber.trim().toUpperCase())) e.roll = isFaculty ? 'Employee ID must be 5 to 20 letters or numbers' : 'Roll number must be 5 to 20 letters or numbers';
    if (!branchId) e.branch = isFaculty ? 'Choose your department' : 'Choose your branch';
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setFormError('Please fix the highlighted fields.');
      return;
    }
    setSaving(true);
    try {
      // Check the invite code first so a typo is fixed now instead of silently losing the reward
      const code = refCode.trim().toUpperCase();
      if (code) {
        const check = await workerClient.validateReferralCode(code).catch(() => null);
        const valid = (check as any)?.valid ?? (check as any)?.data?.valid;
        if (check && valid === false) {
          setErrors({ ref: 'This referral code is not valid. Check it or clear the box.' });
          setFormError('Please fix the referral code.');
          setSaving(false);
          return;
        }
      }
      const meta = (user as any)?.user_metadata || {};
      await studentService.saveCompleteAcademicProfile({
        name: fullName.replace(/\s+/g, ' ').trim(),
        phone,
        email: user?.email || '',
        avatar_url: meta.avatar_url || meta.picture || null,
        roll_number: rollNumber.trim().toUpperCase(),
        college_id: collegeId,
        branch_id: branchId,
        user_type: userType,
        referral_code: code || undefined,
      });
      try { localStorage.removeItem('bl_referral_code'); document.cookie = 'bl_referral_code=; path=/; max-age=0; SameSite=Lax'; } catch {}
      setSaved(true);
      void onSaved(); // leave straight away; the app refreshes the profile in the background
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (/mobile number is already/i.test(msg)) {
        setErrors({ phone: msg });
        setFormError('That mobile number is already registered.');
      } else if (/already registered|CONFLICT/i.test(msg) || err?.status === 409) {
        setErrors({ roll: msg || 'This roll number is already used by another account.' });
        setFormError('That roll number is already registered.');
      } else {
        setFormError(msg || 'Could not save your profile. Check your internet and try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const router = useRouter();
  const skip = () => { skipProfileForNow(); router.replace(nextPath || '/app/home'); };
  const goBack = () => { if (typeof window !== 'undefined' && window.history.length > 1) router.back(); else router.push('/app/home'); };
  const [leaving, setLeaving] = useState(false);
  // Signed in with the wrong email? Log out and sign in again with the right one.
  const logout = async () => {
    setLeaving(true);
    try { await authService.logout(); } catch { /* still clear the local session below */ }
    try { await fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clear: true }) }); } catch { /* ignore */ }
    window.location.href = '/login';
  };

  const clear = (k: keyof Errors) => setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF7F0]">
      <div className="mx-auto w-full max-w-[430px] min-h-[100dvh] bg-white shadow-xl flex flex-col">
        <header className="relative bg-gradient-to-br from-[#FF6B00] to-[#FF8A3D] text-white px-5 pt-14 pb-4 rounded-b-[24px]">
          <button type="button" onClick={goBack} aria-label="Go back" className="absolute left-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur active:scale-95">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={logout} disabled={leaving} aria-label="Log out" className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-2 text-xs font-extrabold text-white backdrop-blur active:scale-95 disabled:opacity-60">
            {leaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}Log out
          </button>
          <h1 className="text-xl font-black tracking-tight">Almost there!</h1>
          <p className="text-xs text-white/90 mt-1">Just a few quick details, about 20 seconds.</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-white/25 overflow-hidden"><div className="h-full bg-white rounded-full transition-all duration-300" style={{ width: `${(filled / totalFields) * 100}%` }} /></div>
            <span className="text-xs font-bold tabular-nums">{filled}/{totalFields}</span>
          </div>
        </header>

        <form onSubmit={submit} noValidate className="flex-1 flex flex-col px-4 pt-4 pb-[calc(11rem+env(safe-area-inset-bottom))] gap-3.5">
          {formError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" /><span>{formError}</span>
            </div>
          )}

          <section className="space-y-2">
            <h2 className="text-xs font-black text-gray-500">I am a</h2>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-gray-100" role="radiogroup" aria-label="Account type">
              {([['student', 'Student', GraduationCap], ['faculty', 'Faculty', BriefcaseBusiness]] as const).map(([val, label, Icon]) => (
                <button key={val} type="button" role="radio" aria-checked={userType === val} onClick={() => setUserType(val)}
                  className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${userType === val ? 'bg-white text-[#FF6B00] shadow-sm' : 'text-gray-500'}`}>
                  <Icon className="w-4 h-4" />{label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            
            <Field label="Full name" icon={<User className="w-3.5 h-3.5" />} error={errors.name}>
              <input type="text" autoComplete="name" value={fullName} onChange={(e) => { setFullName(e.target.value); clear('name'); }} placeholder="As on your college ID" className={inputCls(!!errors.name)} />
            </Field>
            <Field label="Mobile number" icon={<Phone className="w-3.5 h-3.5" />} error={errors.phone}>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 text-sm font-bold text-gray-600">+91</span>
                <input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); clear('phone'); }} placeholder="9876543210" className={`${inputCls(!!errors.phone)} !rounded-l-none`} />
              </div>
            </Field>
            {user?.email && (
              <Field label="Email" icon={<Mail className="w-3.5 h-3.5" />}>
                <div className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold text-gray-600 flex items-center justify-between gap-2"><span className="truncate">{user.email}</span><ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /></div>
              </Field>
            )}
          </section>

          <section className="space-y-3">
            
            <Field label="College" icon={<Building2 className="w-3.5 h-3.5" />}>
              <div className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-700">{collegeName}</div>
            </Field>
            <Field label={isFaculty ? 'Employee / ID number' : 'Roll number'} icon={<Hash className="w-3.5 h-3.5" />} error={errors.roll} hint={isFaculty ? 'Your staff ID. It is unique to you.' : 'Your college student ID. It is unique to you.'}>
              <input type="text" autoCapitalize="characters" autoComplete="off" value={rollNumber} onChange={(e) => { setRollNumber(e.target.value.toUpperCase()); clear('roll'); }} placeholder="e.g. 21ME1A0501" className={`${inputCls(!!errors.roll)} font-mono tracking-wide`} />
            </Field>
            <Field label={isFaculty ? 'Department' : 'Branch / department'} icon={<MapPin className="w-3.5 h-3.5" />} error={errors.branch}>
              <select value={branchId} onChange={(e) => { setBranchId(e.target.value); clear('branch'); }} className={inputCls(!!errors.branch)}>
                <option value="">{isFaculty ? 'Select your department' : 'Select your branch'}</option>
                {branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
          </section>

          {showRef ? (
            <section className="space-y-3">
              <Field label="Referral code (optional)" icon={<Gift className="w-3.5 h-3.5" />} error={errors.ref} hint="Join with a friend's code and you both earn BLINTZY coins on your first order.">
                <input type="text" autoCapitalize="characters" autoComplete="off" value={refCode} onChange={(e) => { setRefCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)); clear('ref'); }} placeholder="e.g. BLZ8X4P2" className={`${inputCls(!!errors.ref)} font-mono tracking-widest`} />
              </Field>
            </section>
          ) : (
            <button type="button" onClick={() => setShowRef(true)} className="self-start text-xs font-bold text-[#FF6B00]">Have a referral code?</button>
          )}

          <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white/95 backdrop-blur border-t border-gray-100 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="submit" disabled={saving || saved} className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-extrabold text-base shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition-all">
              {saving ? <><Loader2 className="w-5 h-5 animate-spin" /> Saving…</> : saved ? <><CheckCircle2 className="w-5 h-5" /> Saved</> : 'Save & continue'}
            </button>
            <button type="button" onClick={skip} disabled={saving || saved} className="mt-1.5 w-full py-2 text-xs font-bold text-gray-500 active:opacity-70">Skip for now</button>
          </div>
        </form>
      </div>
    </div>
  );
}
