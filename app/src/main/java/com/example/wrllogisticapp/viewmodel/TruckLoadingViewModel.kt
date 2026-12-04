package com.example.wrllogisticapp.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import com.example.wrllogisticapp.data.ApiException
import com.example.wrllogisticapp.data.Repository
import com.example.wrllogisticapp.data.ScanItem
import com.example.wrllogisticapp.data.TrackingDocument
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class SessionForm(
    val documentId: String = "",
    val sessionId: String = "",
    val addedBy: String = "",
    val vehicleNo: String = "",
    val ewayBillNo: String = "",
    val location: String = "",
    val type: String = "",
    val dockNo: String = "",
)

data class LoadScanForm(
    val modelName: String = "",
    val modelCode: String = "",
    val fgSerialNo: String = "",
    val assetCode: String = "",
)

/** Process 02 – Truck Loading (port of pages/TruckLoading.jsx). */
class TruckLoadingViewModel : BaseViewModel() {
    var sessionForm by mutableStateOf(SessionForm(sessionId = generateSessionId()))
        private set
    var sessionStarted by mutableStateOf(false)
        private set
    var trackingDoc by mutableStateOf<TrackingDocument?>(null)
        private set
    var items by mutableStateOf<List<ScanItem>>(emptyList())
        private set
    var scanForm by mutableStateOf(LoadScanForm())
        private set
    var loading by mutableStateOf(false)
        private set
    var flash by mutableStateOf<Flash?>(null)
        private set

    private var flashJob: Job? = null

    fun updateSession(transform: (SessionForm) -> SessionForm) {
        sessionForm = transform(sessionForm)
    }

    fun updateScan(transform: (LoadScanForm) -> LoadScanForm) {
        scanForm = transform(scanForm)
    }

    fun changeSession() {
        sessionStarted = false
    }

    fun startSession() {
        if (loading) return
        val s = sessionForm
        if (s.documentId.isBlank() || s.sessionId.isBlank() || s.addedBy.isBlank()) {
            toastError("Document ID, Session ID and Added By are required")
            return
        }
        loading = true
        viewModelScope.launch {
            try {
                val data = Repository.getSession(s.documentId)
                trackingDoc = data.trackingDocument
                items = data.items
                // Resuming: keep using the Session_ID the document was created with.
                data.trackingDocument?.sessionId?.let { existing ->
                    sessionForm = sessionForm.copy(sessionId = existing)
                }
                sessionStarted = true
                toast(
                    if (data.trackingDocument != null) "Resumed existing session"
                    else "New session ready — scan the first item to create it"
                )
            } catch (e: ApiException) {
                toastError(e.message ?: "Could not load session")
            } finally {
                loading = false
            }
        }
    }

    fun scan() {
        if (loading) return
        val s = sessionForm
        val f = scanForm
        if (f.modelName.isBlank() || f.modelCode.isBlank() || f.fgSerialNo.isBlank()) {
            toastError("Model name, model code and serial number are required")
            return
        }
        // The backend writes TempDispatch *before* it checks Vehicle_No, so a missing vehicle number on the
        // first scan would leave an orphan row. Catch it here instead.
        if (trackingDoc == null && s.vehicleNo.isBlank()) {
            toastError("Vehicle No is required for a new document. Tap Change and add it.")
            return
        }
        val serial = f.fgSerialNo.trim()
        if (items.any { it.fgSerialNo.equals(serial, ignoreCase = true) }) {
            showFlash(Flash.Error)
            toastError("$serial is already scanned in this document")
            scanForm = scanForm.copy(fgSerialNo = "")
            return
        }
        loading = true
        viewModelScope.launch {
            try {
                Repository.scanTruckLoading(
                    modelName = f.modelName,
                    modelCode = f.modelCode,
                    fgSerialNo = f.fgSerialNo,
                    assetCode = f.assetCode,
                    sessionId = s.sessionId,
                    documentId = s.documentId,
                    addedBy = s.addedBy,
                    ewayBillNo = s.ewayBillNo,
                    vehicleNo = s.vehicleNo,
                    location = s.location,
                    type = s.type,
                    dockNo = s.dockNo,
                )
                showFlash(Flash.Success)
                toast("Logged $serial")
                // Keep model name/code for the next cabinet of the same model.
                scanForm = scanForm.copy(fgSerialNo = "", assetCode = "")
                refreshSession()
            } catch (e: ApiException) {
                showFlash(Flash.Error)
                toastError(e.message ?: "Scan failed")
            } finally {
                loading = false
            }
        }
    }

    private suspend fun refreshSession() {
        try {
            val data = Repository.getSession(sessionForm.documentId)
            trackingDoc = data.trackingDocument
            items = data.items
        } catch (_: ApiException) {
            // best-effort refresh
        }
    }

    private fun showFlash(value: Flash) {
        flashJob?.cancel()
        flash = value
        flashJob = viewModelScope.launch {
            delay(650)
            flash = null
        }
    }

    private companion object {
        /** Same shape as the sample Session_IDs in task.md (e.g. WTDP20260813063651). */
        fun generateSessionId(): String =
            "WTDP" + SimpleDateFormat("yyyyMMddHHmmss", Locale.US).format(Date())
    }
}
