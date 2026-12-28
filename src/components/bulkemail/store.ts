"use client";

import { create } from "zustand";
import type { CsvRecipient, EmailFormState } from "./types";

type BulkEmailStore = {
  form: EmailFormState;
  setSubject: (subject: string) => void;
  setBody: (body: string) => void;
  setRecipientMode: (mode: 'test' | 'all' | 'csv') => void;
  setTestEmails: (emails: string[]) => void;
  setCsvEmails: (emails: CsvRecipient[]) => void;
  setCsvFields: (fields: string[]) => void;
  setUseNames: (useNames: boolean) => void;
  resetForm: () => void;
};

const initialState: EmailFormState = {
  subject: "",
  body: "",
  recipientMode: 'test',
  testEmails: [],
  csvEmails: [],
  csvFields: [],
  useNames: false,
};

export const useBulkEmailStore = create<BulkEmailStore>()((set) => ({
  form: initialState,
  setSubject: (subject) => set((state) => ({ form: { ...state.form, subject } })),
  setBody: (body) => set((state) => ({ form: { ...state.form, body } })),
  setRecipientMode: (mode) => set((state) => ({ form: { ...state.form, recipientMode: mode } })),
  setTestEmails: (emails) => set((state) => ({ form: { ...state.form, testEmails: emails } })),
  setCsvEmails: (emails) => set((state) => ({ form: { ...state.form, csvEmails: emails } })),
  setCsvFields: (fields) => set((state) => ({ form: { ...state.form, csvFields: fields } })),
  setUseNames: (useNames) => set((state) => ({ form: { ...state.form, useNames } })),
  resetForm: () => set({ form: initialState }),
}));
