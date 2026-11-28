import mysql from "mysql2/promise";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool: PostgresPool, types: postgresTypes } = pg;
// Keep DATE values as calendar-date strings and TIMESTAMP values as their raw
// wall-clock strings instead of parsing either through the machine timezone.
postgresTypes.setTypeParser(1082, (value) => value);
postgresTypes.setTypeParser(1114, (value) => value);
export const DB_DIALECT = (process.env.DB_DIALECT || "mysql").trim().toLowerCase();

if (!["mysql", "postgres"].includes(DB_DIALECT)) {
    throw new Error("DB_DIALECT must be either 'mysql' or 'postgres'.");
}

const postgresIdColumns = {
    users: "userid",
    oauth_accounts: "id",
    categories: "categoryid",
    transactions: "transactionid",
    budgets: "budgetid",
    scenarios: "scenarioid",
    scenario_changes: "scenario_changeid",
    goals: "goalid",
    password_reset_tokens: "id"
};

const translateDateFormatting = (sql) => sql.replace(
    /DATE_FORMAT\(\s*([\w.]+)\s*,\s*'(%Y-%m-%d|%Y-%m)'\s*\)/gi,
    (_match, expression, format) => `TO_CHAR(${expression}, '${format === "%Y-%m-%d" ? "YYYY-MM-DD" : "YYYY-MM"}')`
);

const toPostgresSql = (sql) => {
    let translated = translateDateFormatting(sql)
        .replace(/\bCURDATE\(\)/gi, "CURRENT_DATE")
        .replace(/\bNOW\(\)/gi, "CURRENT_TIMESTAMP");

    const insertMatch = translated.match(/^\s*INSERT\s+INTO\s+([a-z_][\w]*)/i);
    if (insertMatch && !/\bRETURNING\b/i.test(translated)) {
        const idColumn = postgresIdColumns[insertMatch[1].toLowerCase()];
        if (idColumn) {
            translated = `${translated.trim().replace(/;$/, "")} RETURNING ${idColumn}`;
        }
    }

    let index = 0;
    return translated.replace(/\?/g, () => `$${++index}`);
};

const adaptPostgresResult = (result) => {
    if (["INSERT", "UPDATE", "DELETE"].includes(result.command)) {
        const insertedIdRow = result.rows[0];
        const insertId = insertedIdRow
            ? Object.values(insertedIdRow)[0]
            : undefined;

        return [{
            affectedRows: result.rowCount,
            ...(insertId === undefined ? {} : { insertId })
        }];
    }

    return [result.rows];
};

const postgresConnection = (client) => ({
    query: async (sql, values = []) => adaptPostgresResult(
        await client.query(toPostgresSql(sql), values)
    ),
    beginTransaction: () => client.query("BEGIN"),
    commit: () => client.query("COMMIT"),
    rollback: () => client.query("ROLLBACK"),
    release: () => client.release()
});

const createPostgresPool = () => {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is required when DB_DIALECT=postgres.");
    }

    const postgresPool = new PostgresPool({
        connectionString: process.env.DATABASE_URL,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000
    });
    postgresPool.on("error", (error) => {
        console.error("Unexpected PostgreSQL pool error:", error);
    });

    return {
        query: async (sql, values = []) => adaptPostgresResult(
            await postgresPool.query(toPostgresSql(sql), values)
        ),
        getConnection: async () => postgresConnection(await postgresPool.connect()),
        end: () => postgresPool.end()
    };
};

export const pool = DB_DIALECT === "postgres"
    ? createPostgresPool()
    : mysql.createPool({
        host: process.env.MYSQLHOST || "localhost",
        user: process.env.MYSQLUSER || "root",
        password: process.env.MYSQLPASSWORD || process.env.DB_PASS,
        database: process.env.MYSQLDATABASE || "financemanager",
        port: Number(process.env.MYSQLPORT || 3306),
        waitForConnections: true,
        connectionLimit: 10,
        ssl: {
            rejectUnauthorized: false
        }
    });

export const connectDB = () => pool;

export const verifyDatabaseConnection = async () => {
    await pool.query("SELECT 1");
};
