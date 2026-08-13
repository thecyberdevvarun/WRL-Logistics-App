import { getPool, sql } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// POST /api/v1/fg-unloading/scan
export const scanFGUnloading = asyncHandler(async (req, res) => {
  const { FGSerialNo, ScannerNo } = req.body;

  // Validate required fields
  const requiredFields = {
    FGSerialNo,
    ScannerNo,
  };

  const missingFields = Object.entries(requiredFields)
    .filter(([_, value]) => !value)
    .map(([key]) => key);

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${missingFields.join(", ")} ${
        missingFields.length === 1 ? "is" : "are"
      } required`,
      missingFields,
    });
  }

  const pool = await getPool();

  // --------------------------------------------------
  // 1. Check if FG Serial is already scanned
  // --------------------------------------------------
  const duplicateCheck = await pool
    .request()
    .input("FGSerialNo", sql.VarChar(50), FGSerialNo).query(`
      SELECT TOP 1 *
      FROM DispatchUnloading
      WHERE FGSerialNo = @FGSerialNo
    `);

  if (duplicateCheck.recordset.length > 0) {
    return res.status(409).json({
      success: false,
      message: `FG Serial No ${FGSerialNo} has already been scanned`,
      data: duplicateCheck.recordset[0],
    });
  }

  // --------------------------------------------------
  // 2. Fetch ModelName and AssetCode using FGSerialNo
  // --------------------------------------------------
  const materialResult = await pool
    .request()
    .input("serial", sql.VarChar(50), FGSerialNo).query(`
      SELECT
        mb.VSerial AS AssetCode,
        m.Name AS ModelName
      FROM MaterialBarcode AS mb
      INNER JOIN Material AS m
        ON mb.Material = m.MatCode
      WHERE mb.serial = @serial
        AND mb.Type = 100
    `);

  // Check if FG Serial exists
  if (materialResult.recordset.length === 0) {
    return res.status(404).json({
      success: false,
      message: `FG Serial No ${FGSerialNo} not found`,
    });
  }

  const material = materialResult.recordset[0];

  // --------------------------------------------------
  // 3. Insert only if it is not a duplicate
  // --------------------------------------------------
  const result = await pool
    .request()
    .input("ModelName", sql.VarChar(50), material.ModelName)
    .input("FGSerialNo", sql.VarChar(50), FGSerialNo)
    .input("AssetCode", sql.VarChar(50), material.AssetCode || null)
    .input("BatchCode", sql.VarChar(50), "NA")
    .input("ScannerNo", sql.VarChar(50), ScannerNo).query(`
      INSERT INTO DispatchUnloading (
        ModelName,
        FGSerialNo,
        AssetCode,
        BatchCode,
        ScannerNo,
        DateTime
      )
      OUTPUT INSERTED.*
      VALUES (
        @ModelName,
        @FGSerialNo,
        @AssetCode,
        @BatchCode,
        @ScannerNo,
        GETDATE()
      )
    `);

  const record = result.recordset[0];

  return res.status(201).json({
    success: true,
    message: "FG Unloading scan recorded",
    data: record,
  });
});

// GET /api/fg-unloading
export const listDispatchUnloading = asyncHandler(async (req, res) => {
  const pool = await getPool();

  const result = await pool.request().query(`
      SELECT TOP 100
        ModelName,
        FGSerialNo,
        AssetCode,
        BatchCode,
        ScannerNo,
        DateTime
      FROM DispatchUnloading
      ORDER BY DateTime DESC
    `);

  res.status(200).json({
    success: true,
    data: result.recordset,
  });
});

// GET /api/fg-unloading/:serial
export const findBySerial = asyncHandler(async (req, res) => {
  const { serial } = req.params;

  const pool = await getPool();

  const result = await pool
    .request()
    .input("FGSerialNo", sql.VarChar(50), serial).query(`
      SELECT *
      FROM DispatchUnloading
      WHERE FGSerialNo = @FGSerialNo
      ORDER BY DateTime DESC
    `);

  res.status(200).json({
    success: true,
    data: result.recordset,
  });
});
