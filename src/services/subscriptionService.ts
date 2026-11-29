import axios from 'axios';
import axiosInstance from './axiosInstance';
import { triggerBlobDownload } from '@/lib/download';

export interface SubscriptionVacancyRef {
  id?: string;
  title?: string;
  is_deleted?: boolean;
}

export interface Subscription {
  id?: string;
  fullName: string;
  age?: string;
  gender?: string;
  resume_file?: string;
  phone: string;
  email?: string;
  major?: string;
  vacansy_id?: string;
  vacancy_id?: string;
  vacancy?: SubscriptionVacancyRef;
  status?: string;
  notes?: string;
  is_active?: boolean;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

function normalizeResumeFileName(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/?(?:files\/)+/, '')
    .trim();
  return normalized || undefined;
}

function mapSubscription(sub: Record<string, unknown>): Subscription {
  const rawVacancy =
    sub.vacancy && typeof sub.vacancy === 'object'
      ? (sub.vacancy as Record<string, unknown>)
      : undefined;

  const rawVacancyId = sub.vacansy_id || sub.vacancy_id || rawVacancy?.id;
  const vacancyId = rawVacancyId ? String(rawVacancyId) : undefined;

  return {
    id: sub.id ? String(sub.id) : undefined,
    fullName: String(sub.fullName || ''),
    age: sub.age !== undefined && sub.age !== null && String(sub.age).trim() !== '' ? String(sub.age) : undefined,
    gender: sub.gender !== undefined && sub.gender !== null && String(sub.gender).trim() !== '' ? String(sub.gender) : undefined,
    resume_file: normalizeResumeFileName(sub.resume_file),
    phone: String(sub.phone || ''),
    email: sub.email !== undefined && sub.email !== null && String(sub.email).trim() !== '' ? String(sub.email) : undefined,
    major: sub.major !== undefined && sub.major !== null && String(sub.major).trim() !== '' ? String(sub.major) : undefined,
    vacansy_id: vacancyId,
    vacancy_id: vacancyId,
    vacancy: rawVacancy
      ? {
          id: rawVacancy.id ? String(rawVacancy.id) : undefined,
          title: typeof rawVacancy.title === 'string' && rawVacancy.title.trim() ? rawVacancy.title.trim() : undefined,
          is_deleted: typeof rawVacancy.is_deleted === 'boolean' ? rawVacancy.is_deleted : undefined,
        }
      : undefined,
    status: typeof sub.status === 'string' && sub.status.trim() ? sub.status : undefined,
    notes: typeof sub.notes === 'string' && sub.notes.trim() ? sub.notes : undefined,
    is_active: typeof sub.is_active === 'boolean' ? sub.is_active : undefined,
    is_deleted: typeof sub.is_deleted === 'boolean' ? sub.is_deleted : undefined,
    created_at: sub.created_at ? String(sub.created_at) : undefined,
    updated_at: sub.updated_at ? String(sub.updated_at) : undefined,
    deleted_at: (sub.deleted_at as string | null | undefined) ?? null,
  };
}

export const subscriptionService = {
  async getSubscriptions(): Promise<Subscription[]> {
    const response = await axiosInstance.get('/subscriptions');
    const rawData: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || []);

    return rawData.map(mapSubscription);
  },

  async getDeletedSubscriptions(): Promise<Subscription[]> {
    const response = await axiosInstance.get('/subscriptions/deleted');
    const rawData: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || []);
    return rawData.map(mapSubscription);
  },

  async downloadResume(fileName: string): Promise<void> {
    const cleanName = normalizeResumeFileName(fileName);
    if (!cleanName) {
      throw new Error("Rezyume fayli nomi topilmadi");
    }
    try {
      const response = await axiosInstance.get<Blob>(
        `/files/${encodeURIComponent(cleanName)}`,
        { responseType: 'blob' }
      );
      const blob =
        response.data instanceof Blob
          ? response.data
          : new Blob([response.data], { type: 'application/pdf' });
      triggerBlobDownload(blob, cleanName);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed: unknown = JSON.parse(text);
          if (parsed && typeof parsed === 'object') {
            error.response.data = parsed;
          }
        } catch {
          // Leave Blob data intact if response is not JSON
        }
      }
      throw error;
    }
  },

  async deleteSubscription(id: string): Promise<{ message: string }> {
    const response = await axiosInstance.delete(`/subscriptions/${encodeURIComponent(id)}`);
    return response.data;
  },
};
