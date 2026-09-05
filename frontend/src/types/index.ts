export interface SearchFormData {
  industry:       string;
  job_title:      string;
  location:       string;
  company_size:   string;
  keywords:       string;
  num_leads:      number;
  max_iterations: number;
}

export interface Lead {
  id?:              string;
  search_id?:       string;
  name:             string;
  company:          string;
  role:             string;
  website:          string;
  linkedin_url?:    string;
  relevance_reason: string;
  confidence:       "high" | "medium" | "low";
}

export interface Search {
  id:           string;
  user_id:      string;
  industry:     string;
  job_title:    string;
  location:     string;
  company_size: string;
  keywords:     string;
  num_leads:    number;
  status:       "running" | "completed" | "error";
  created_at:   string;
  leads?:       Lead[];
}

export type LogType = "status" | "thinking" | "search" | "lead";

export interface LogEntry {
  type:    LogType;
  message: string;
  ts:      number;
}

export type SearchStatus = "idle" | "running" | "completed" | "error";
