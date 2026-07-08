import type { Request, Response } from 'express';
import sendResponse from '../../utility/sendResponse';
import type { IIssueQueryFilters } from './issues.interface';
import { issuesService } from './issues.service';

const createIssues = async (req: Request, res: Response) => {
  // console.log('To response issues create (controller):', req.currentUser); //for checking to auth middleware
  try {
    const { title, description, type } = req.body;

    const result = await issuesService.createIssuesIntoDB({
      title,
      description,
      type,
      reporter_id: req.currentUser!.id as number,
    });
    console.log(result);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'Issue created successfully',
      data: result.rows[0],
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

const getAllIssues = async (req: Request, res: Response) => {
  try {
    const { sort, type, status } = req.query;

    const filters: IIssueQueryFilters = {};

    if (sort === 'newest' || sort === 'oldest') {
      filters.sort = sort;
    }

    if (type === 'bug' || type === 'feature_request') {
      filters.type = type;
    }

    if (
      status === 'open' ||
      status === 'in_progress' ||
      status === 'resolved'
    ) {
      filters.status = status;
    }

    const result = await issuesService.getAllIssuesIntoDB(filters);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Issues retrieved successfully',
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

const getSingleIssue = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await issuesService.getSingleIssueFromDB(id as string);

    if (!result) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: 'Issue not found',
      });
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Issue retrieved successfully',
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

const issueUpdate = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, type } = req.body;
    const currentUser = req.currentUser!;

    const existingIssue = await issuesService.getIssueByIdFromDB(id as string);

    if (!existingIssue) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: 'Issue not found',
      });
    }

    // Maintainer: any issue
    // Contributor: own issue only, and only if status is open
    if (currentUser.role === 'contributor') {
      if (existingIssue.reporter_id !== currentUser.id) {
        return sendResponse(res, {
          statusCode: 403,
          success: false,
          message: 'You can only update your own issues',
        });
      }

      if (existingIssue.status !== 'open') {
        return sendResponse(res, {
          statusCode: 409,
          success: false,
          message: 'Only open issues can be updated by contributors',
        });
      }
    }

    if (type !== undefined && type !== 'bug' && type !== 'feature_request') {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: 'Type must be bug or feature_request',
      });
    }

    const result = await issuesService.updateIssueFromDB(id as string, {
      title,
      description,
      type,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Issue updated successfully',
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

const issueDelete = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deletedCount = await issuesService.deleteIssueFromDB(id as string);

    if (!deletedCount) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: 'Issue not found',
      });
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Issue deleted successfully',
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};
export const issuesController = {
  createIssues,
  getAllIssues,
  getSingleIssue,
  issueUpdate,
  issueDelete,
};
