import { createRequire } from 'module';
    const require = createRequire(import.meta.url);

// src/app.ts
import express from "express";

// src/modules/users/user.route.ts
import { Router } from "express";

// src/utility/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  db_connection_string: process.env.DB_CONNECTION,
  port: process.env.PORT,
  jwtSecret: process.env.JWT_SECRET
};
var config_default = config;

// src/db/index.ts
import { Pool } from "pg";
var pool = new Pool({
  connectionString: config_default.db_connection_string
});
var intoDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY,
      name VARCHAR(20),
      email VARCHAR(25) UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role VARCHAR(15) DEFAULT 'contributor',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      )`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS issues(
        id SERIAL PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        description TEXT NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('bug', 'feature_request')),
        status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
        reporter_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )`);
    console.log("Yeah! Database successfully connected.");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/users/user.service.ts
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users(name,email,password,role) VALUES($1,$2,$3,COALESCE($4,'contributor')) RETURNING *`,
    [name, email, hashPassword, role]
  );
  delete result.rows[0].password;
  return result;
};
var signInUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const userResult = await pool.query(`SELECT * FROM users WHERE email =$1`, [
    email
  ]);
  if (userResult.rows.length === 0) {
    throw new Error("Invalid Credentials");
  }
  const user = userResult.rows[0];
  const matchPassword = await bcrypt.compare(password, user.password);
  if (!matchPassword) {
    throw new Error("Invalid Credentials");
  }
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
  const accessToken = jwt.sign(jwtPayload, config_default.jwtSecret, {
    expiresIn: "1d"
  });
  delete userResult.rows[0].password;
  return { accessToken, userResult };
};
var userService = {
  createUserIntoDB,
  signInUserIntoDB
};

// src/types/index.ts
var USER_ROLE = {
  contributor: "contributor",
  maintainer: "maintainer"
};

// src/modules/users/user.controller.ts
var createUser = async (req, res) => {
  try {
    const { role } = req.body;
    if (role !== void 0 && !Object.values(USER_ROLE).includes(role)) {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Role must be contributor or maintainer"
      });
    }
    const result = await userService.createUserIntoDB(req.body);
    console.log(result);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var signInUser = async (req, res) => {
  try {
    const result = await userService.signInUserIntoDB(req.body);
    const { accessToken, userResult } = result;
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Login successful",
      data: { token: accessToken, user: userResult.rows[0] }
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var userController = {
  createUser,
  signInUser
};

// src/modules/users/user.route.ts
var router = Router();
router.post("/signup", userController.createUser);
router.post("/login", userController.signInUser);
var userRoute = router;

// src/modules/issues/issues.route.ts
import { Router as Router2 } from "express";

// src/modules/issues/issues.service.ts
var createIssuesIntoDB = async (payload) => {
  const { title, description, type, reporter_id } = payload;
  const result = await pool.query(
    `INSERT INTO issues (title, description, type, reporter_id)
    VALUES ($1, $2, $3, $4)
    RETURNING id, title, description, type, status, reporter_id, created_at, updated_at`,
    [title, description, type, reporter_id]
  );
  return result;
};
var getAllIssuesIntoDB = async (filters) => {
  const { sort = "newest", type, status } = filters;
  const conditions = [];
  const values = [];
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
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = sort === "oldest" ? "ORDER BY created_at ASC" : "ORDER BY created_at DESC";
  const issuesResult = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
     FROM issues ${whereClause} ${orderBy}`,
    values
  );
  const issues = issuesResult.rows;
  if (issues.length === 0) {
    return [];
  }
  const reporterIds = [...new Set(issues.map((issue) => issue.reporter_id))];
  const reportersResult = await pool.query(
    `SELECT id, name, role FROM users WHERE id = ANY($1)`,
    [reporterIds]
  );
  const reporterMap = Object.fromEntries(
    reportersResult.rows.map((reporter) => [
      reporter.id,
      reporter
    ])
  );
  return issues.map((issue) => {
    const { reporter_id, ...issueData } = issue;
    return {
      ...issueData,
      reporter: reporterMap[reporter_id]
    };
  });
};
var getSingleIssueFromDB = async (id) => {
  const issueResult = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
      FROM issues WHERE id = $1`,
    [id]
  );
  const issue = issueResult.rows[0];
  if (!issue) {
    return null;
  }
  const reporterResult = await pool.query(
    `SELECT id, name, role FROM users WHERE id = $1`,
    [issue.reporter_id]
  );
  const { reporter_id, ...issueData } = issue;
  return {
    ...issueData,
    reporter: reporterResult.rows[0]
  };
};
var getIssueByIdFromDB = async (id) => {
  const result = await pool.query(
    `SELECT id, title, description, type, status, reporter_id, created_at, updated_at
      FROM issues WHERE id = $1`,
    [id]
  );
  return result.rows[0];
};
var updateIssueFromDB = async (id, payload) => {
  const { title, description, type } = payload;
  const fields = [];
  const values = [];
  let paramIndex = 1;
  if (title !== void 0) {
    fields.push(`title = $${paramIndex}`);
    values.push(title);
    paramIndex++;
  }
  if (description !== void 0) {
    fields.push(`description = $${paramIndex}`);
    values.push(description);
    paramIndex++;
  }
  if (type !== void 0) {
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
     SET ${fields.join(", ")}
     WHERE id = $${paramIndex}
     RETURNING id, title, description, type, status, reporter_id, created_at, updated_at`,
    values
  );
  return result.rows[0];
};
var deleteIssueFromDB = async (id) => {
  const result = await pool.query(
    `DELETE FROM issues WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rowCount;
};
var issuesService = {
  createIssuesIntoDB,
  getAllIssuesIntoDB,
  getSingleIssueFromDB,
  getIssueByIdFromDB,
  updateIssueFromDB,
  deleteIssueFromDB
};

// src/modules/issues/issues.controller.ts
var createIssues = async (req, res) => {
  try {
    const { title, description, type } = req.body;
    const result = await issuesService.createIssuesIntoDB({
      title,
      description,
      type,
      reporter_id: req.currentUser.id
    });
    console.log(result);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Issue created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var getAllIssues = async (req, res) => {
  try {
    const { sort, type, status } = req.query;
    const filters = {};
    if (sort === "newest" || sort === "oldest") {
      filters.sort = sort;
    }
    if (type === "bug" || type === "feature_request") {
      filters.type = type;
    }
    if (status === "open" || status === "in_progress" || status === "resolved") {
      filters.status = status;
    }
    const result = await issuesService.getAllIssuesIntoDB(filters);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Issues retrieved successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var getSingleIssue = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await issuesService.getSingleIssueFromDB(id);
    if (!result) {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "Issue not found"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Issue retrieved successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var issueUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, type } = req.body;
    const currentUser = req.currentUser;
    const existingIssue = await issuesService.getIssueByIdFromDB(id);
    if (!existingIssue) {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "Issue not found"
      });
    }
    if (currentUser.role === "contributor") {
      if (existingIssue.reporter_id !== currentUser.id) {
        return sendResponse_default(res, {
          statusCode: 403,
          success: false,
          message: "You can only update your own issues"
        });
      }
      if (existingIssue.status !== "open") {
        return sendResponse_default(res, {
          statusCode: 409,
          success: false,
          message: "Only open issues can be updated by contributors"
        });
      }
    }
    if (type !== void 0 && type !== "bug" && type !== "feature_request") {
      return sendResponse_default(res, {
        statusCode: 400,
        success: false,
        message: "Type must be bug or feature_request"
      });
    }
    const result = await issuesService.updateIssueFromDB(id, {
      title,
      description,
      type
    });
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Issue updated successfully",
      data: result
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var issueDelete = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedCount = await issuesService.deleteIssueFromDB(id);
    if (!deletedCount) {
      return sendResponse_default(res, {
        statusCode: 404,
        success: false,
        message: "Issue not found"
      });
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Issue deleted successfully"
    });
  } catch (error) {
    sendResponse_default(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error
    });
  }
};
var issuesController = {
  createIssues,
  getAllIssues,
  getSingleIssue,
  issueUpdate,
  issueDelete
};

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized access!!"
        });
      }
      const decoded = jwt2.verify(
        token,
        config_default.jwtSecret
      );
      const userData = await pool.query(`SELECT * FROM users WHERE email=$1`, [
        decoded.email
      ]);
      const user = userData.rows[0];
      if (userData.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found!"
        });
      }
      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized!!,This role have no access!"
        });
      }
      req.currentUser = decoded;
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_default = auth;

// src/modules/issues/issues.route.ts
var router2 = Router2();
router2.post(
  "/",
  auth_default(USER_ROLE.contributor, USER_ROLE.maintainer),
  issuesController.createIssues
);
router2.get("/", issuesController.getAllIssues);
router2.get("/:id", issuesController.getSingleIssue);
router2.patch(
  "/:id",
  auth_default(USER_ROLE.contributor, USER_ROLE.maintainer),
  issuesController.issueUpdate
);
router2.delete(
  "/:id",
  auth_default(USER_ROLE.maintainer),
  issuesController.issueDelete
);
var issueRoute = router2;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.status(200).json({
    message: "DevPulse",
    author: "Ibrahim Rifat"
  });
});
app.use("/api/auth", userRoute);
app.use("/api/issues", issueRoute);
var app_default = app;

// src/server.ts
var main = async () => {
  await intoDB();
  app_default.listen(config_default.port, () => {
    console.log(`Example app listening on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map