package expo.modules.wrldb

import android.media.AudioManager
import android.media.ToneGenerator
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS bridge for [Db]. Every call resolves to an envelope instead of rejecting:
 *   { ok: true,  data: ... }   or   { ok: false, message: "<text safe to show the operator>" }
 * so the exact messages from Db.kt (e.g. "FG Already Scanned") reach the UI unwrapped.
 *
 * AsyncFunction bodies run on Expo's background queue (not the JS or UI thread), so blocking JDBC is fine here.
 */
class WrlDbModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("WrlDb")

        /** Stores the login for both servers; later calls use it. */
        AsyncFunction("configure") { cfg: Map<String, String> ->
            Db.config = cfg.toDbConfig()
            true
        }

        /** Tests the login being edited in Settings (not necessarily the saved one). */
        AsyncFunction("testConnection") { cfg: Map<String, String> ->
            envelope { Db.testConnection(cfg.toDbConfig()) }
        }

        AsyncFunction("scanUnloading") { raw: String, scannerNo: String ->
            envelope { Db.scanUnloading(raw, scannerNo).toMap() }
        }

        AsyncFunction("createOrResumeSession") { vehicleNo: String, dockNo: String, by: String ->
            envelope {
                val (session, resumed) = Db.createOrResumeSession(vehicleNo, dockNo, by)
                mapOf("session" to session.toMap(), "resumed" to resumed)
            }
        }

        AsyncFunction("openSessions") {
            envelope { Db.openSessions().map { it.toMap() } }
        }

        AsyncFunction("sessionItems") { documentId: Int ->
            envelope { Db.sessionItems(documentId).map { it.toMap() } }
        }

        AsyncFunction("scanDispatch") { documentId: Int, raw: String, by: String ->
            envelope { Db.scanDispatch(documentId, raw, by).toMap() }
        }

        AsyncFunction("removeFromSession") { documentId: Int, fgSerialNo: String, by: String ->
            envelope {
                Db.removeFromSession(documentId, fgSerialNo, by)
                true
            }
        }

        AsyncFunction("completeDispatch") { documentId: Int, by: String ->
            envelope { Db.completeDispatch(documentId, by) }
        }

        /** Error beep (the original ScanErrorDialog played TONE_SUP_ERROR); vibration is done from JS. */
        AsyncFunction("alertError") {
            // ToneGenerator can fail to initialise on some devices; the dialog still shows.
            val tone = runCatching { ToneGenerator(AudioManager.STREAM_NOTIFICATION, 100) }.getOrNull()
            if (tone != null) {
                tone.startTone(ToneGenerator.TONE_SUP_ERROR, 600)
                Thread.sleep(700)
                tone.release()
            }
            true
        }
    }
}

private inline fun envelope(block: () -> Any?): Map<String, Any?> =
    try {
        mapOf("ok" to true, "data" to block())
    } catch (e: ClassNotFoundException) {
        // Db.connect() loads the jTDS driver by name; this only happens if a build lacks the dependency.
        mapOf("ok" to false, "message" to "The SQL Server driver is missing from this build. Reinstall the app.")
    } catch (e: Throwable) {
        mapOf("ok" to false, "message" to e.userMessage())
    }

private fun Map<String, String>.toDbConfig() = DbConfig(
    wwms = DbEndpoint(
        server = this["wwmsServer"].orEmpty().trim(),
        database = this["wwmsDatabase"].orEmpty().trim(),
        user = this["wwmsUser"].orEmpty().trim(),
        password = this["wwmsPassword"].orEmpty(),
    ),
    material = DbEndpoint(
        server = this["materialServer"].orEmpty().trim(),
        database = this["materialDatabase"].orEmpty().trim(),
        user = this["materialUser"].orEmpty().trim(),
        password = this["materialPassword"].orEmpty(),
    ),
)

private fun Fg.toMap() = mapOf("modelName" to modelName, "fgSerialNo" to fgSerialNo, "assetCode" to assetCode)

private fun Session.toMap() = mapOf(
    "documentId" to documentId, "sessionId" to sessionId, "vehicleNo" to vehicleNo, "dockNo" to dockNo, "count" to count,
)

private fun Item.toMap() = mapOf(
    "modelName" to modelName, "fgSerialNo" to fgSerialNo, "assetCode" to assetCode, "addedOn" to addedOn,
)
