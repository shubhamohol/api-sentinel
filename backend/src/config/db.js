
import "dotenv/config";
import mysql from "mysql2/promise";

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve the trusted MySQL public key.
const configDirectory = dirname(fileURLToPath(import.meta.url));

const publicKeyPath = resolve(
  configDirectory,
  "../../certs/mysql-server-public-key.pem"
);

const serverPublicKey = readFileSync(publicKeyPath, "utf8");

// Create a reusable MySQL connection pool.
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "api_sentinel",

  // Use the trusted RSA public key for authentication.
  serverPublicKey,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Test database connection.
export async function testDatabaseConnection() {
  const connection = await pool.getConnection();

  try {
    const [rows] = await connection.query(
      `SELECT
         DATABASE() AS databaseName,
         VERSION() AS mysqlVersion,
         CURRENT_USER() AS mysqlUser`
    );

    return rows[0];
  } finally {
    connection.release();
  }
}
