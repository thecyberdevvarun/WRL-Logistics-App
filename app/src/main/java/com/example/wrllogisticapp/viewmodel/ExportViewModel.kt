package com.example.wrllogisticapp.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import com.example.wrllogisticapp.data.ApiException
import com.example.wrllogisticapp.data.Repository
import com.example.wrllogisticapp.data.ScanItem
import com.example.wrllogisticapp.data.TrackingDocument
import kotlinx.coroutines.launch

/** Process 03 – Export Dispatch (port of pages/Export.jsx). */
class ExportViewModel : BaseViewModel() {
    var documentId by mutableStateOf("")
        private set
    var trackingDoc by mutableStateOf<TrackingDocument?>(null)
        private set
    var items by mutableStateOf<List<ScanItem>>(emptyList())
        private set
    var exported by mutableStateOf<List<ScanItem>>(emptyList())
        private set
    var loading by mutableStateOf(false)
        private set
    var loaded by mutableStateOf(false)
        private set

    fun updateDocumentId(value: String) {
        documentId = value
    }

    fun load() {
        if (loading) return
        if (documentId.isBlank()) {
            toastError("Enter a Document ID")
            return
        }
        loading = true
        viewModelScope.launch {
            try {
                val data = Repository.getSession(documentId)
                trackingDoc = data.trackingDocument
                items = data.items
                exported = emptyList()
                loaded = true
                if (data.trackingDocument == null) toastError("No document found with that ID")
            } catch (e: ApiException) {
                toastError(e.message ?: "Could not load document")
            } finally {
                loading = false
            }
        }
    }

    fun export() {
        if (loading) return
        loading = true
        viewModelScope.launch {
            try {
                val result = Repository.exportDispatchRecord(documentId)
                exported = result.records
                items = emptyList()
                toast(result.message)
            } catch (e: ApiException) {
                toastError(e.message ?: "Export failed")
                loading = false
                return@launch
            }
            // Refresh the header separately so a refresh hiccup isn't reported as "Export failed".
            try {
                trackingDoc = Repository.getSession(documentId).trackingDocument
            } catch (_: ApiException) {
                // ignore
            } finally {
                loading = false
            }
        }
    }

    fun viewExported() {
        if (loading) return
        loading = true
        viewModelScope.launch {
            try {
                exported = Repository.getExportedRecords(documentId)
            } catch (e: ApiException) {
                toastError(e.message ?: "Could not load exported records")
            } finally {
                loading = false
            }
        }
    }
}
