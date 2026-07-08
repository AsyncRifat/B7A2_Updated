export type IssueType = 'bug' | 'feature_request';
export type IssueStatus = 'open' | 'in_progress' | 'resolved';
export type IssueSort = 'newest' | 'oldest';

export interface IIssueCreateBody {
  title: string;
  description: string;
  type: IssueType;
}

export interface IIssueCreatePayload extends IIssueCreateBody {
  reporter_id: number;
}

export interface IIssueUpdatePayload {
  title?: string;
  description?: string;
  type?: IssueType;
}

export interface IIssueQueryFilters {
  sort?: IssueSort;
  type?: IssueType;
  status?: IssueStatus;
}

export interface IIssueReporter {
  id: number;
  name: string;
  role: string;
}

export interface IIssueWithReporter {
  id: number;
  title: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  reporter: IIssueReporter;
  created_at: Date;
  updated_at: Date;
}
