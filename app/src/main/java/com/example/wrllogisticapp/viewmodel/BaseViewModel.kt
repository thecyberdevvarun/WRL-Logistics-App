package com.example.wrllogisticapp.viewmodel

import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow

/** A short message shown as a toast (react-hot-toast equivalent). */
data class UiMessage(val text: String, val isError: Boolean)

/** Brief green/red highlight on the scan field after a scan (the web's flash-success / flash-error). */
enum class Flash { Success, Error }

abstract class BaseViewModel : ViewModel() {
    private val _messages = MutableSharedFlow<UiMessage>(extraBufferCapacity = 16)
    val messages: SharedFlow<UiMessage> = _messages.asSharedFlow()

    protected fun toast(text: String) {
        _messages.tryEmit(UiMessage(text, isError = false))
    }

    protected fun toastError(text: String) {
        _messages.tryEmit(UiMessage(text, isError = true))
    }
}
