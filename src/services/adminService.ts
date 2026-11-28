import axiosInstance from './axiosInstance';

export interface Admin {
  id?: string;
  email: string;
  name: string;
  password?: string;
  role?: 'admin' | 'super_admin';
  is_active?: boolean;
  created_at?: string;
}

function mapAdmin(item: Record<string, unknown>): Admin {
  const rawRole = item.role === 'super_admin' ? 'super_admin' : item.role === 'admin' ? 'admin' : undefined;
  return {
    id: item.id ? String(item.id) : undefined,
    email: String(item.email || ''),
    name: String(item.name || ''),
    role: rawRole,
    is_active: typeof item.is_active === 'boolean' ? item.is_active : undefined,
    created_at: item.created_at ? String(item.created_at) : undefined,
  };
}

export const adminService = {
  async getAdmins(): Promise<Admin[]> {
    const response = await axiosInstance.get('/admins');
    const raw: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || []);
    return raw.map(mapAdmin);
  },

  async createAdmin(admin: Pick<Admin, 'email' | 'name'> & { password: string }): Promise<Admin> {
    const response = await axiosInstance.post('/admins', {
      email: admin.email.trim(),
      name: admin.name.trim(),
      password: admin.password,
    });
    return response.data?.data || response.data;
  },

  async updateAdmin(email: string, admin: Partial<Pick<Admin, 'name' | 'password'>>): Promise<Admin> {
    const payload: Partial<Pick<Admin, 'name' | 'password'>> = {};
    if (admin.name !== undefined) payload.name = admin.name.trim();
    if (admin.password !== undefined && admin.password.length > 0) payload.password = admin.password;

    const response = await axiosInstance.put(`/admins/${encodeURIComponent(email)}`, payload);
    return response.data?.data || response.data;
  },

  async deleteAdmin(email: string): Promise<void> {
    await axiosInstance.delete(`/admins/${encodeURIComponent(email)}`);
  },
};
