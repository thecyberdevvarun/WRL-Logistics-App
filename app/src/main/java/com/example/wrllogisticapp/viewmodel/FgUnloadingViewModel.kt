package com.example.wrllogisticapp.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import com.example.wrllogisticapp.data.ApiException
import com.example.wrllogisticapp.data.Repository
import com.example.wrllogisticapp.data.ScanItem
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

data class FgForm(
    val modelName: String = "",
    val scannerNo: String = "",
    val fgSerialNo: String = "",
    val assetCode: String = "",
    val batchCode: String = "",
)

/** Process 01 – FG Unloading (port of pages/FGUnloading.jsx). */
class FgUnloadingViewModel : BaseViewModel() {
    var form by mutableStateOf(FgForm())
        private set
    var recent by mutableStateOf<List<ScanItem>>(emptyList())
        private set
    var loading by mutableStateOf(false)
        private set
    var flash by mutableStateOf<Flash?>(null)
        private set

    private var flashJob: Job? = null

    init {
        refreshRecent()
    }

    fun updateForm(transform: (FgForm) -> FgForm) {
        form = transform(form)
    }

    fun refreshRecent() {
        viewModelScope.launch {
            try {
                recent = Repository.listFgUnloading().take(15)
            } catch (_: ApiException) {
                // best-effort; a failed list shouldn't block scanning
            }
        }
    }

    fun submit() {
        if (loading) return
        val f = form
        if (f.modelName.isBlank() || f.fgSerialNo.isBlank()) {
            toastError("Model name and serial number are required")
            return
        }
        loading = true
        viewModelScope.launch {
            try {
                Repository.scanFgUnloading(f.modelName, f.scannerNo, f.fgSerialNo, f.assetCode, f.batchCode)
                showFlash(Flash.Success)
                toast("Logged ${f.fgSerialNo.trim()}")
                // Keep model + scanner for the next cabinet, clear the per-item fields.
                form = form.copy(fgSerialNo = "", assetCode = "", batchCode = "")
                refreshRecent()
            } catch (e: ApiException) {
                showFlash(Flash.Error)
                toastError(e.message ?: "Scan failed")
            } finally {
                loading = false
            }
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
}
