import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Save, UserCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CareerRole } from '../types';
import { Badge, Button, Card } from '../components/ui/Primitives';

const profileSchema = z.object({
  name: z.string().min(2),
  college: z.string().min(2),
  academicYear: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']),
  department: z.string().min(2),
  preferredDomain: z.string().min(2),
  weeklyHours: z.coerce.number().min(3).max(60),
  activeRoleId: z.string().min(1),
});

type ProfileForm = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [saving, setSaving] = useState(false);

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      college: user?.college || '',
      academicYear: user?.academicYear || '1st Year',
      department: user?.department || '',
      preferredDomain: user?.preferredDomain || '',
      weeklyHours: user?.weeklyHours || 10,
      activeRoleId: user?.activeRoleId || 'fullstack-web-developer',
    },
  });

  useEffect(() => {
    api.roles.list().then((r) => setRoles(r.roles)).catch(() => {});
  }, []);

  const onSubmit = async (values: ProfileForm) => {
    setSaving(true);
    try {
      await updateProfile(values);
      toast.success('Student profile updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-borderc bg-elevated/70 px-3.5 py-2.5 text-sm text-primary focus:border-violet-500 focus:outline-none';

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Badge variant="violet">Account & Preferences</Badge>
          {user?.isDemo && <Badge variant="amber">Sample Demo Account</Badge>}
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-primary">Student Profile</h1>
        <p className="text-sm text-secondary mt-1">
          Your academic year, weekly study hours, and active role automatically tune your personalized roadmap.
        </p>
      </div>

      <Card>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-borderc">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
              <UserCircle className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold text-primary">{user?.email}</p>
              <p className="text-xs text-muted">Auth Provider: {user?.authProvider}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Student Name</label>
              <input {...form.register('name')} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">College Name</label>
              <input {...form.register('college')} className={inputCls} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Academic Year</label>
              <select {...form.register('academicYear')} className={inputCls}>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Branch / Department</label>
              <input {...form.register('department')} className={inputCls} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary mb-1.5">Active Target Career Role</label>
              <select {...form.register('activeRoleId')} className={inputCls}>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.roleName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Weekly Study Hours</label>
              <input type="number" min={3} max={60} {...form.register('weeklyHours')} className={inputCls} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-secondary mb-1.5">Preferred Technology Domain</label>
            <input {...form.register('preferredDomain')} className={inputCls} />
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
