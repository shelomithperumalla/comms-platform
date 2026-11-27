export type Campaign = {
  id: number;
  title: string;
  objective: string;
  location: string;
  segment: number | null;
  key_message: string;
  scheduled_at: string | null;
  channels: string[];
  status: string;
  created_at: string;
};