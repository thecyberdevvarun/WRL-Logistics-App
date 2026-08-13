import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { getPool } from './src/config/db.js';
import { errorHandler, notFound } from './src/middlewares/errorHandler.js';


const app = express();
app.use(express.json());

app.use("/health", (req, res) => {
  res.json({ success: true, message: "Server is running" });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

getPool()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MSSQL. Server not started.', err.message);
    process.exit(1);
  });