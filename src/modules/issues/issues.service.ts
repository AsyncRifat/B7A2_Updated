import { pool } from '../../db';
import type {
  IIssueCreatePayload,
  IIssueQueryFilters,
  IIssueUpdatePayload,
  IIssueWithReporter,
  IssueStatus,
  IssueType,
} from './issues.interface';

const createIssuesIntoDB = async (payload: IIssueCreatePayload) => {
  const { title, description, type, reporter_id } = payload;

  const result = await pool.query(
    `INSERT INTO issues (title, description, type, reporter_id)
    VALUES ($1, $2, $3, $4)
    RETURNING id, title, description, type, status, reporter_id, created_at, updated_at`,
    [title, description, type, reporter_id],
  );

  return result;
};

const getAllIssuesIntoDB = async (
  filters: IIssueQueryFilters,
): Promise<IIssueWithReporter[]> => {
  const { sort = 'newest', type, status } = filters;

  const conditions: string[] = [];
  const values: string[] = [];
  let paramIndex = 1;

  if (type) {
    conditions.push(`type = $${paramIndex}`);
    values.push(type);
    paramIndex++;
  }

  if (status) {
    conditions.push(`status = $${paramIndex}`);
    values.push(status);
    paramIndex++;
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const orderBy =
    sort === 'oldest' ? 'ORDER BY created_at ASC' : 'ORDER BY created_at DESC';

  const issuesResult = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
     FROM issues ${whereClause} ${orderBy}`,
    values,
  );

  const issues = issuesResult.rows as Array<{
    id: number;
    title: string;
    description: string;
    type: IssueType;
    status: IssueStatus;
    reporter_id: number;
    created_at: Date;
    updated_at: Date;
  }>;

  if (issues.length === 0) {
    return [];
  }

  const reporterIds = [...new Set(issues.map(issue => issue.reporter_id))];

  const reportersResult = await pool.query(
    `SELECT id, name, role FROM users WHERE id = ANY($1)`,
    [reporterIds],
  );

  const reporterMap = Object.fromEntries(
    reportersResult.rows.map((reporter: { id: number }) => [
      reporter.id,
      reporter,
    ]),
  );

  return issues.map(issue => {
    const { reporter_id, ...issueData } = issue;

    return {
      ...issueData,
      reporter: reporterMap[reporter_id],
    } as IIssueWithReporter;
  });
};

const getSingleIssueFromDB = async (
  id: string,
): Promise<IIssueWithReporter | null> => {
  const issueResult = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
      FROM issues WHERE id = $1`,
    [id],
  );

  const issue = issueResult.rows[0] as
    | {
        id: number;
        title: string;
        description: string;
        type: IssueType;
        status: IssueStatus;
        reporter_id: number;
        created_at: Date;
        updated_at: Date;
      }
    | undefined;

  if (!issue) {
    return null;
  }

  const reporterResult = await pool.query(
    `SELECT id, name, role FROM users WHERE id = $1`,
    [issue.reporter_id],
  );

  const { reporter_id, ...issueData } = issue;

  return {
    ...issueData,
    reporter: reporterResult.rows[0],
  } as IIssueWithReporter;
};

const getIssueByIdFromDB = async (id: string) => {
  const result = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
      FROM issues WHERE id = $1`,
    [id],
  );

  return result.rows[0] as
    | {
        id: number;
        title: string;
        description: string;
        type: IssueType;
        status: IssueStatus;
        reporter_id: number;
        created_at: Date;
        updated_at: Date;
      }
    | undefined;
};

const updateIssueFromDB = async (id: string, payload: IIssueUpdatePayload) => {
  const { title, description, type } = payload;

  const fields: string[] = [];
  const values: (string | number)[] = [];
  let paramIndex = 1;

  if (title !== undefined) {
    fields.push(`title = $${paramIndex}`);
    values.push(title);
    paramIndex++;
  }

  if (description !== undefined) {
    fields.push(`description = $${paramIndex}`);
    values.push(description);
    paramIndex++;
  }

  if (type !== undefined) {
    fields.push(`type = $${paramIndex}`);
    values.push(type);
    paramIndex++;
  }

  if (fields.length === 0) {
    return getIssueByIdFromDB(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE issues
     SET ${fields.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING id, title, description, type, status, reporter_id, created_at, updated_at`,
    values,
  );

  return result.rows[0];
};

const deleteIssueFromDB = async (id: string) => {
  const result = await pool.query(
    `DELETE FROM issues WHERE id = $1 RETURNING id`,
    [id],
  );

  return result.rowCount;
};

export const issuesService = {
  createIssuesIntoDB,
  getAllIssuesIntoDB,
  getSingleIssueFromDB,
  getIssueByIdFromDB,
  updateIssueFromDB,
  deleteIssueFromDB,
};
