package expo.modules.wrldb

// Port of scanHelpers.js parseFgLabel / getModelCodeFromSerial.

/** Real FG labels wrap every field in literal square brackets, e.g. "[42540260800605]". */
private fun stripBrackets(s: String) = s.trim().removePrefix("[").removeSuffix("]").trim()

/** "[FGMATERIAL];[COUNTRY];[COLOR];[GRAPHICS];[SERIAL];[VSERIAL]" -> SERIAL (field 5), or null if malformed. */
fun parseFgSerial(rawBarcode: String): String? {
    val parts = rawBarcode.trim().split(";")
    if (parts.size != 6) return null
    return stripBrackets(parts[4]).ifEmpty { null }
}

/** ModelCode is the 4 digits right after the leading digit of the FG serial: "41795260803230" -> "1795". */
fun modelCodeFromSerial(serial: String) = serial.drop(1).take(4)
