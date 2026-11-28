import axiosInstance from './axiosInstance';

export interface Vacancy {
  id?: string;
  title: string;
  description: string;
  location: string;
  experience: string;
  requirement: string;
  is_active?: boolean;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  deleted_by?: string | null;
}

export type CreateVacancyPayload = {
  title: string;
  description: string;
  location?: string;
  experience?: string;
  requirement?: string;
};

export type UpdateVacancyPayload = Partial<CreateVacancyPayload>;

function mapVacancy(item: Record<string, unknown>): Vacancy {
  return {
    id: item.id !== undefined && item.id !== null ? String(item.id) : undefined,
    title: String(item.title || ''),
    description: String(item.description || ''),
    location: item.location ? String(item.location) : '',
    experience: item.experience ? String(item.experience) : '',
    requirement: item.requirement ? String(item.requirement) : '',
    is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
    is_deleted: Boolean(item.is_deleted),
    created_at: item.created_at ? String(item.created_at) : undefined,
    updated_at: item.updated_at ? String(item.updated_at) : undefined,
    deleted_at: (item.deleted_at as string | null | undefined) ?? null,
    created_by: (item.created_by as string | null | undefined) ?? null,
    updated_by: (item.updated_by as string | null | undefined) ?? null,
    deleted_by: (item.deleted_by as string | null | undefined) ?? null,
  };
}

export const vacancyService = {
  async getVacancies(): Promise<Vacancy[]> {
    const response = await axiosInstance.get('/vacancies');
    const raw: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || []);
    return raw.map(mapVacancy);
  },

  async getVacancy(id: string): Promise<Vacancy> {
    const response = await axiosInstance.get(`/vacancies/${encodeURIComponent(id)}`);
    const item = (response.data?.data || response.data) as Record<string, unknown>;
    return mapVacancy(item);
  },

  async getDeletedVacancies(): Promise<Vacancy[]> {
    const response = await axiosInstance.get('/vacancies/deleted');
    const raw: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || []);
    return raw.map(mapVacancy);
  },

  async createVacancy(vacancy: CreateVacancyPayload): Promise<Vacancy> {
    const payload: CreateVacancyPayload = {
      title: vacancy.title.trim(),
      description: vacancy.description.trim(),
      ...(vacancy.location?.trim() ? { location: vacancy.location.trim() } : {}),
      ...(vacancy.experience?.trim() ? { experience: vacancy.experience.trim() } : {}),
      ...(vacancy.requirement?.trim() ? { requirement: vacancy.requirement.trim() } : {}),
    };
    const response = await axiosInstance.post('/vacancies', payload);
    return response.data?.data || response.data;
  },

  async updateVacancy(id: string, vacancy: UpdateVacancyPayload): Promise<Vacancy> {
    const payload: UpdateVacancyPayload = {};
    if (vacancy.title !== undefined) payload.title = vacancy.title.trim();
    if (vacancy.description !== undefined) payload.description = vacancy.description.trim();
    if (vacancy.location !== undefined) payload.location = vacancy.location.trim();
    if (vacancy.experience !== undefined) payload.experience = vacancy.experience.trim();
    if (vacancy.requirement !== undefined) payload.requirement = vacancy.requirement.trim();

    const response = await axiosInstance.put(`/vacancies/${encodeURIComponent(id)}`, payload);
    return response.data?.data || response.data;
  },

  async deleteVacancy(id: string): Promise<void> {
    await axiosInstance.delete(`/vacancies/${encodeURIComponent(id)}`);
  },
};
