package com.example.wrllogisticapp.data

import org.json.JSONObject

/** One function per backend endpoint (the frontend/src/api files). */
object Repository {

    // ---- Process 01: FG Unloading ----------------------------------------------------------

    suspend fun scanFgUnloading(
        modelName: String,
        scannerNo: String,
        fgSerialNo: String,
        assetCode: String,
        batchCode: String,
    ) {
        val body = JSONObject()
            .put("ModelName", modelName.trim())
            .put("FGSerialNo", fgSerialNo.trim())
            .putIfNotBlank("ScannerNo", scannerNo)
            .putIfNotBlank("AssetCode", assetCode)
            .putIfNotBlank("BatchCode", batchCode)
        ApiClient.post("/fg-unloading/scan", body)
    }

    suspend fun listFgUnloading(): List<ScanItem> =
        ApiClient.get("/fg-unloading").optJSONArray("data").objects().map { it.toScanItem(timeKey = "DateTime") }

    // ---- Process 02: Truck Loading ---------------------------------------------------------

    suspend fun scanTruckLoading(
        modelName: String,
        modelCode: String,
        fgSerialNo: String,
        assetCode: String,
        sessionId: String,
        documentId: String,
        addedBy: String,
        ewayBillNo: String,
        vehicleNo: String,
        location: String,
        type: String,
        dockNo: String,
    ) {
        val body = JSONObject()
            .put("ModelName", modelName.trim())
            .put("ModelCode", modelCode.trim())
            .put("FGSerialNo", fgSerialNo.trim())
            .put("Session_ID", sessionId.trim())
            .put("Document_ID", idValue(documentId))
            .put("AddedBy", addedBy.trim())
            .putIfNotBlank("AssetCode", assetCode)
            .putIfNotBlank("EwayBill_No", ewayBillNo)
            .putIfNotBlank("Vehicle_No", vehicleNo)
            .putIfNotBlank("Location", location)
            .putIfNotBlank("Type", type)
            .putIfNotBlank("DockNo", dockNo)
        ApiClient.post("/dispatch/scan", body)
    }

    suspend fun getSession(documentId: String): SessionData {
        val data = ApiClient.get("/dispatch/${ApiClient.segment(documentId)}").optJSONObject("data")
        return SessionData(
            trackingDocument = data?.optJSONObject("trackingDocument")?.toTrackingDocument(),
            items = data?.optJSONArray("items").objects().map { it.toScanItem() },
        )
    }

    // ---- Process 03: Export ----------------------------------------------------------------

    suspend fun exportDispatchRecord(documentId: String): ExportResult {
        val json = ApiClient.post("/export", JSONObject().put("Document_ID", idValue(documentId)))
        return ExportResult(
            message = json.optString("message").ifBlank { "Exported" },
            records = json.optJSONArray("data").objects().map { it.toScanItem() },
        )
    }

    suspend fun getExportedRecords(documentId: String): List<ScanItem> =
        ApiClient.get("/export/${ApiClient.segment(documentId)}").optJSONArray("data").objects().map { it.toScanItem() }

    // ---- helpers ---------------------------------------------------------------------------

    /** Document_ID is an INT column; send a number when the text is numeric, otherwise pass it through. */
    private fun idValue(raw: String): Any = raw.trim().toLongOrNull() ?: raw.trim()

    private fun JSONObject.putIfNotBlank(key: String, value: String): JSONObject {
        if (value.isNotBlank()) put(key, value.trim())
        return this
    }
}
