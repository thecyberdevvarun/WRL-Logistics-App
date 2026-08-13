import express from "express";
import dotenv from "dotenv";
dotenv.config();
// import routes from './src/routes/index.js';
import { errorHandler, notFound } from './src/middlewares/errorHandler.js';
import { getPool } from './src/config/db.js';


const app = express();
app.use(express.json());

app.use("/health", (req, res) => {
  res.json({ success: true, message: "Server is running" });
});
// app.use('/api/v1', routes);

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