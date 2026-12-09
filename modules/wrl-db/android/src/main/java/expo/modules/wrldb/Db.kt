package expo.modules.wrldb

import java.sql.Connection
import java.sql.DriverManager
import java.sql.ResultSet
import java.sql.SQLException
import java.sql.Types
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/*
 * Direct SQL Server access — a port of fgUnloadingScan.controller.js, fgDispatchScan.controller.js
 * and scanHelpers.js. Two servers, like the backend's dbConfig1/dbConfig2: WWMS (dispatch tables)
 * and the Material database Garuda_WRL_LIVE (MaterialBarcode/Material, read-only FG lookup).
 * (Lives in the Expo native module so the React Native UI can call it; Expo runs AsyncFunction on a background thread.)
 * Timestamps use GETDATE() on the WWMS server, whose clock must be IST (what nowIST() wrote).
 */

// Fixed BatchCode for every FG Unloading insert
private const val UNLOADING_BATCH_CODE = "NA"

/** One SQL Server login, entered per device in the Settings dialog (never compiled into the APK). */
data class DbEndpoint(val server: String, val database: String, val user: String, val password: String) {
    val isComplete get() = server.isNotBlank() && database.isNotBlank() && user.isNotBlank()
}

data class DbConfig(val wwms: DbEndpoint, val material: DbEndpoint) {
    val isComplete get() = wwms.isComplete && material.isComplete
}

/** Validation failure; the message is shown to the operator as-is. */
class ScanError(message: String) : Exception(message)

data class Fg(val modelName: String, val fgSerialNo: String, val assetCode: String?)
data class Session(val documentId: Int, val sessionId: String, val vehicleNo: String, val dockNo: String, val count: Int)
data class Item(val modelName: String, val fgSerialNo: String, val assetCode: String?, val addedOn: String)

private class Material(val serial: String, val modelName: String, val assetCode: String?, val status: Int?)

fun Throwable.userMessage(): String = when {
    this is ScanError -> message!!
    this is SQLException && sqlState?.startsWith("08") == true ->
        "Lost connection to the database server. Check the Wi-Fi / plant network and try again."
    this is SQLException -> "Database error: $message"
    else -> message ?: toString()
}

object Db {
    @Volatile var config = DbConfig(DbEndpoint("", "", "", ""), DbEndpoint("", "", "", ""))

    /** Logs in to both servers and touches a table on each. Returns a one-line summary. */
    fun testConnection(cfg: DbConfig): String {
        val wwms = connect(cfg.wwms, WWMS).use { c ->
            c.query("SELECT TOP 1 1 FROM dbo.DispatchUnloading") { true }
            c.query("SELECT @@SERVERNAME") { it.getString(1) }.first()
        }
        val material = connect(cfg.material, MATERIAL).use { c ->
            c.query("SELECT TOP 1 1 FROM dbo.MaterialBarcode") { true }
            c.query("SELECT @@SERVERNAME") { it.getString(1) }.first()
        }
        return "WWMS: $wwms, Material: $material"
    }

    // ---- FG Unloading -------------------------------------------------------------------------

    /** [scannerNo] is the device name from Settings, saved as DispatchUnloading.ScannerNo. */
    fun scanUnloading(rawBarcode: String, scannerNo: String): Fg = db {
        // DispatchErrorLog.Session_ID is NOT NULL — Unloading has no session, so use a station marker.
        val tag = "UNLOADING-$scannerNo".take(50)
        val serial = parseFgSerial(rawBarcode) ?: run {
            logError(tag, errorMessage = "Improper Data Format for FG", errorId = 3)
            fail("Invalid FG Label Format")
        }
        val m = lookup(serial) ?: run {
            logError(tag, fgSerialNo = serial, errorMessage = "Invalid FG Serial Number", errorId = 7)
            fail("Invalid FG Serial Number")
        }
        if (exists("SELECT 1 FROM DispatchUnloading WHERE FGSerialNo = ?", m.serial)) {
            logDuplicate(m)
            fail("FG Already Scanned")
        }
        try {
            update(
                "INSERT INTO DispatchUnloading (ModelName, FGSerialNo, AssetCode, BatchCode, ScannerNo, DateTime) " +
                    "VALUES (?, ?, ?, ?, ?, GETDATE())",
                m.modelName, m.serial, m.assetCode, UNLOADING_BATCH_CODE, scannerNo,
            )
        } catch (e: SQLException) {
            // Race: another scanner unloaded this serial between the pre-check and the insert
            if (e.isUniqueViolation()) { logDuplicate(m); fail("FG Already Scanned") }
            throw e
        }
        Fg(m.modelName, m.serial, m.assetCode)
    }

    // ---- FG Dispatch: sessions ----------------------------------------------------------------

    /** One Open session per vehicle — resumes it instead of creating a new one. Returns (session, resumed). */
    fun createOrResumeSession(vehicleNo: String, dockNo: String, by: String): Pair<Session, Boolean> = db {
        val existing = query(
            "SELECT TOP 1 Document_ID, Session_ID, Vehicle_No, DockNo, Count FROM Tracking_Document " +
                "WHERE Vehicle_No = ? AND LatestStatus = 'Open' ORDER BY Generated_On DESC",
            vehicleNo,
        ) { it.toSession() }.firstOrNull()
        if (existing != null) return@db existing to true

        // Session_ID = "WTDP" + yyyyMMddHHmmss (IST), the legacy format
        val created = query(
            "INSERT INTO Tracking_Document (Session_ID, Vehicle_No, DockNo, Generated_On, Generated_By, Count, LatestStatus) " +
                "OUTPUT INSERTED.Document_ID, INSERTED.Session_ID " +
                "VALUES ('WTDP' + FORMAT(GETDATE(), 'yyyyMMddHHmmss'), ?, ?, GETDATE(), ?, 0, 'Open')",
            vehicleNo, dockNo, by,
        ) { Session(it.getInt(1), it.getString(2), vehicleNo, dockNo, 0) }.first()
        created to false
    }

    fun openSessions(): List<Session> = db {
        query(
            "SELECT Document_ID, Session_ID, Vehicle_No, DockNo, Count FROM Tracking_Document " +
                "WHERE LatestStatus = 'Open' ORDER BY Generated_On DESC",
        ) { it.toSession() }
    }

    fun sessionItems(documentId: Int): List<Item> = db {
        query(
            "SELECT ModelName, FGSerialNo, AssetCode, CONVERT(varchar(19), AddedOn, 120) FROM TempDispatch " +
                "WHERE Document_ID = ? ORDER BY AddedOn DESC",
            documentId,
        ) { Item(it.getString(1), it.getString(2), it.getString(3), it.getString(4)) }
    }

    // ---- FG Dispatch: scan / remove / complete ------------------------------------------------

    fun scanDispatch(documentId: Int, rawBarcode: String, by: String): Item = db {
        val sessionId = openSessionId(documentId, "This dispatch session is not open.")

        val serial = parseFgSerial(rawBarcode) ?: run {
            logError(sessionId, errorMessage = "Improper Data Format for FG", errorId = 3)
            fail("Invalid FG Label Format")
        }
        val m = lookup(serial) ?: run {
            logError(sessionId, fgSerialNo = serial, errorMessage = "Invalid FG Serial Number", errorId = 7)
            fail("Invalid FG Serial Number")
        }
        // AssetCode is optional, but DispatchMaster.AssetCode is NOT NULL — store "" instead of null.
        val assetCode = m.assetCode?.trim().orEmpty()
        val modelCode = modelCodeFromSerial(m.serial)
        fun reject(errorMessage: String, errorId: Int, shown: String): Nothing {
            logError(sessionId, m.serial, assetCode, m.modelName, modelCode, errorMessage, errorId)
            fail(shown)
        }

        if (exists("SELECT 1 FROM DispatchMaster WHERE FGSerialNo = ?", m.serial)) {
            logDuplicate(m); fail("FG Already Dispatched")
        }
        if (exists("SELECT 1 FROM TempDispatch WHERE FGSerialNo = ?", m.serial)) {
            logDuplicate(m); fail("FG Already Being Loaded")
        }
        if (m.status == 11) reject("FG Cabinet Hold in MES", 6, "This FG is on Hold by QA")
        if (m.status == 99) reject("FG Scrapped", 8, "This FG is Scrapped")
        if (!exists("SELECT 1 FROM DispatchUnloading WHERE FGSerialNo = ?", m.serial)) {
            reject("Dispatch Un-Loading Record Does not Exist", 1, "Dispatch Unloading is Pending")
        }

        try {
            transaction {
                update(
                    "INSERT INTO TempDispatch (ModelName, FGSerialNo, AssetCode, Session_ID, AddedOn, AddedBy, Document_ID, ModelCode) " +
                        "VALUES (?, ?, ?, ?, GETDATE(), ?, ?, ?)",
                    m.modelName, m.serial, assetCode, sessionId, by, documentId, modelCode,
                )
                update(
                    "UPDATE Tracking_Document SET Count = ISNULL(Count, 0) + 1, LatestModelName = ?, ModelCode = ? " +
                        "WHERE Document_ID = ?",
                    m.modelName, modelCode, documentId,
                )
            }
        } catch (e: SQLException) {
            if (e.isUniqueViolation()) { logDuplicate(m); fail("FG Already Being Loaded") }
            throw e
        }
        Item(m.modelName, m.serial, assetCode, now())
    }

    fun removeFromSession(documentId: Int, fgSerialNo: String, by: String) = db {
        val sessionId = openSessionId(documentId, "FG can only be removed while the dispatch session is Open.")
        if (!exists("SELECT 1 FROM TempDispatch WHERE FGSerialNo = ? AND Document_ID = ?", fgSerialNo, documentId)) {
            fail("This FG is not part of the current session.")
        }
        transaction {
            update("DELETE FROM TempDispatch WHERE FGSerialNo = ? AND Document_ID = ?", fgSerialNo, documentId)
            update(
                "UPDATE Tracking_Document SET Count = CASE WHEN Count > 0 THEN Count - 1 ELSE 0 END WHERE Document_ID = ?",
                documentId,
            )
            update(
                "INSERT INTO DispatchDeleteLog (DeletedBy, DeletedAt, InputType, SessionID, FGSerialNo, DeletedFrom, NotFoundIn, HasError, ErrorDetail) " +
                    "VALUES (?, GETDATE(), 'DISPATCH_SCAN_REMOVE', ?, ?, 'TempDispatch', NULL, 0, NULL)",
                by, sessionId, fgSerialNo,
            )
        }
    }

    /** Moves the session's TempDispatch rows to DispatchMaster and closes it. Returns the dispatched count. */
    fun completeDispatch(documentId: Int, by: String): Int = db {
        val sessionId = openSessionId(documentId, "This dispatch session is not open.")
        if (!exists("SELECT 1 FROM TempDispatch WHERE Document_ID = ?", documentId)) {
            fail("No FG scanned in this session yet.")
        }
        try {
            transaction {
                val moved = update(
                    "INSERT INTO DispatchMaster (ModelName, FGSerialNo, AssetCode, Session_ID, AddedOn, AddedBy, Document_ID, ModelCode) " +
                        "SELECT ModelName, FGSerialNo, ISNULL(AssetCode, ''), Session_ID, GETDATE(), ?, Document_ID, ModelCode " +
                        "FROM TempDispatch WHERE Document_ID = ?",
                    by, documentId,
                )
                update("DELETE FROM TempDispatch WHERE Document_ID = ?", documentId)
                update("UPDATE Tracking_Document SET LatestStatus = 'Completed' WHERE Document_ID = ?", documentId)
                moved
            }
        } catch (e: SQLException) {
            runCatching { logError(sessionId, errorMessage = "Dispatch completion failed: ${e.message}") }
            throw e
        }
    }

    // ---- scanHelpers ports --------------------------------------------------------------------

    /** FG master lookup on the Material (Garuda_WRL_LIVE) server, over its own short-lived connection. */
    private fun lookup(serial: String): Material? = connect(config.material, MATERIAL).use { c ->
        c.query(
            "SELECT mb.Serial, m.Name, mb.VSerial, mb.Status FROM dbo.MaterialBarcode mb " +
                "INNER JOIN dbo.Material m ON m.MatCode = mb.Material WHERE mb.Serial = ?",
            serial,
        ) { Material(it.getString(1), it.getString(2), it.getString(3), it.getInt(4).takeUnless { _ -> it.wasNull() }) }
            .firstOrNull()
    }

    private fun Connection.logDuplicate(m: Material) {
        update(
            "INSERT INTO DispatchDuplicate (ModelName, FGSerialNo, Datetime) VALUES (?, ?, GETDATE())",
            m.modelName, m.serial,
        )
    }

    private fun Connection.logError(
        sessionId: String,
        fgSerialNo: String? = null,
        assetNo: String? = null,
        modelName: String? = null,
        modelCode: String? = null,
        errorMessage: String,
        errorId: Int? = null,
    ) {
        update(
            "INSERT INTO DispatchErrorLog (Session_ID, FGSerialNo, AssetNo, ModelName, ModelCode, ErrorMessage, ErrorID, ErrorOn) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, GETDATE())",
            sessionId, fgSerialNo, assetNo, modelName, modelCode, errorMessage, errorId,
        )
    }

    private fun Connection.openSessionId(documentId: Int, notOpenMessage: String): String {
        val row = query(
            "SELECT Session_ID, LatestStatus FROM Tracking_Document WHERE Document_ID = ?", documentId,
        ) { it.getString(1) to it.getString(2) }.firstOrNull() ?: fail("Dispatch session not found.")
        if (row.second != "Open") fail(notOpenMessage)
        return row.first
    }

    // ---- JDBC plumbing ------------------------------------------------------------------------

    private const val WWMS = "WWMS"
    private const val MATERIAL = "Material (Garuda)"

    private fun connect(ep: DbEndpoint, label: String): Connection {
        Class.forName("net.sourceforge.jtds.jdbc.Driver")
        val url = "jdbc:jtds:sqlserver://${ep.server.trim()}/${ep.database.trim()};" +
            "loginTimeout=10;socketTimeout=30;sendStringParametersAsUnicode=false"
        return try {
            DriverManager.getConnection(url, ep.user.trim(), ep.password)
        } catch (e: SQLException) {
            // Name the server, so the operator knows which of the two settings to fix.
            throw ScanError(
                if (e.sqlState?.startsWith("08") == true) {
                    "Can't reach the $label server (${ep.server}). Check the Wi-Fi / plant network and Settings."
                } else {
                    "$label server (${ep.server}): ${e.message}"
                }
            )
        }
    }

    /** One short-lived WWMS connection per operation, so Wi-Fi drops between scans don't matter. */
    private fun <T> db(block: Connection.() -> T): T {
        if (!config.isComplete) throw ScanError("Database not configured. Open Settings (gear icon).")
        return connect(config.wwms, WWMS).use { it.block() }
    }

    private fun <T> Connection.transaction(block: () -> T): T {
        autoCommit = false
        try {
            return block().also { commit() }
        } catch (e: Throwable) {
            runCatching { rollback() }
            throw e
        } finally {
            autoCommit = true
        }
    }

    private fun <T> Connection.query(sql: String, vararg args: Any?, map: (ResultSet) -> T): List<T> =
        prepareStatement(sql).use { st ->
            args.forEachIndexed { i, a -> if (a == null) st.setNull(i + 1, Types.VARCHAR) else st.setObject(i + 1, a) }
            st.executeQuery().use { rs -> buildList { while (rs.next()) add(map(rs)) } }
        }

    private fun Connection.update(sql: String, vararg args: Any?): Int =
        prepareStatement(sql).use { st ->
            args.forEachIndexed { i, a -> if (a == null) st.setNull(i + 1, Types.VARCHAR) else st.setObject(i + 1, a) }
            st.executeUpdate()
        }

    private fun Connection.exists(sql: String, vararg args: Any?) = query(sql, *args) { true }.isNotEmpty()

    private fun ResultSet.toSession() = Session(getInt(1), getString(2), getString(3), getString(4).orEmpty(), getInt(5))

    // SQL Server unique-constraint violations — the race-safe backstop behind the pre-checks
    private fun SQLException.isUniqueViolation() = errorCode == 2627 || errorCode == 2601

    private fun fail(message: String): Nothing = throw ScanError(message)

    private fun now() = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(Date())
}
