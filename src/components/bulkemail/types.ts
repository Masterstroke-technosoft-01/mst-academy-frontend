export interface CsvRecipient {
  email: string;
  name?: string;
  vars?: Record<string, string>;
}

export interface EmailFormState {
  subject: string;
  body: string;
  recipientMode: 'test' | 'all' | 'csv';
  testEmails: string[];
  csvEmails: CsvRecipient[];
  csvFields: string[];
  useNames: boolean;
}
