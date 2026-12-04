import sql from "mssql";
import dotenv from "dotenv";

dotenv.config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT || "1433", 10),
  options: {
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate: process.env.DB_TRUST_CERT === "true",
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let poolPromise;

/**
 * Returns a shared MSSQL connection pool, creating it on first call.
 * All models should import this instead of opening their own connections.
 */
export const getPool = () => {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log("MSSQL DB connected successfully.");
        return pool;
      })
      .catch((err) => {
        console.error("MSSQL connection failed:", err.message);
        poolPromise = null; // allow retry on next call
        throw err;
      });
  }
  return poolPromise;
};

export { sql };
