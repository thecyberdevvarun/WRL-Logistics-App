package com.example.wrllogisticapp.data

import org.json.JSONArray
import org.json.JSONObject

/**
 * One scanned cabinet row. Used for DispatchUnloading, TempDispatch and DispatchMaster results,
 * since the screens only ever show serial + model (+ time for unloading).
 */
data class ScanItem(
    val modelName: String,
    val fgSerialNo: String,
    val time: String? = null,
)

/** Header row from Tracking_Document. */
data class TrackingDocument(
    val documentId: String?,
    val sessionId: String?,
    val vehicleNo: String?,
    val count: Int?,
    val latestStatus: String?,
)

/** GET /dispatch/:documentId */
data class SessionData(
    val trackingDocument: TrackingDocument?,
    val items: List<ScanItem>,
)

/** POST /export */
data class ExportResult(
    val message: String,
    val records: List<ScanItem>,
)

// ---- JSON helpers -------------------------------------------------------------------------
// NOTE: org.json's optString() returns the text "null" for JSON null, so use isNull() first.

internal fun JSONObject.str(key: String): String? =
    if (isNull(key)) null else optString(key).takeIf { it.isNotEmpty() }

internal fun JSONObject.intOrNull(key: String): Int? =
    if (isNull(key)) null else optInt(key)

internal fun JSONArray?.objects(): List<JSONObject> {
    if (this == null) return emptyList()
    return (0 until length()).mapNotNull { optJSONObject(it) }
}

internal fun JSONObject.toScanItem(timeKey: String? = null): ScanItem = ScanItem(
    modelName = str("ModelName").orEmpty(),
    fgSerialNo = str("FGSerialNo").orEmpty(),
    time = timeKey?.let { str(it) },
)

internal fun JSONObject.toTrackingDocument(): TrackingDocument = TrackingDocument(
    documentId = str("Document_ID"),
    sessionId = str("Session_ID"),
    vehicleNo = str("Vehicle_No"),
    count = intOrNull("Count"),
    latestStatus = str("LatestStatus"),
)
