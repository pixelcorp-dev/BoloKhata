package com.bolokhata.app.data

import android.content.Context
import android.provider.ContactsContract
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class PhoneContact(val name: String, val phone: String)

/**
 * Reads names and phone numbers from the device phonebook. Called only after the
 * user taps "Import from contacts" and grants READ_CONTACTS. Nothing is uploaded.
 */
object ContactsReader {

    suspend fun read(context: Context): List<PhoneContact> = withContext(Dispatchers.IO) {
        val seen = LinkedHashMap<String, PhoneContact>()
        val projection = arrayOf(
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            ContactsContract.CommonDataKinds.Phone.NUMBER,
        )
        runCatching {
            context.contentResolver.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                projection,
                null,
                null,
                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC",
            )?.use { cursor ->
                val nameIndex = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
                val numberIndex = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.NUMBER)
                while (cursor.moveToNext()) {
                    val name = cursor.getString(nameIndex)?.trim().orEmpty()
                    val number = cursor.getString(numberIndex)?.replace(Regex("[^\\d+]"), "").orEmpty()
                    if (name.isBlank() || number.length < 6) continue
                    seen.putIfAbsent(name.lowercase() + number, PhoneContact(name, number))
                }
            }
        }
        seen.values.sortedBy { it.name.lowercase() }
    }

    /** Resolves the single contact returned by the system contact picker. */
    fun fromPicker(context: Context, uri: android.net.Uri): PhoneContact? {
        var name = ""
        var phone = ""
        runCatching {
            context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIndex = cursor.getColumnIndex(ContactsContract.Contacts.DISPLAY_NAME)
                    if (nameIndex >= 0) name = cursor.getString(nameIndex)?.trim().orEmpty()
                    val idIndex = cursor.getColumnIndex(ContactsContract.Contacts._ID)
                    val id = if (idIndex >= 0) cursor.getString(idIndex) else null
                    if (id != null) {
                        context.contentResolver.query(
                            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                            arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER),
                            ContactsContract.CommonDataKinds.Phone.CONTACT_ID + " = ?",
                            arrayOf(id),
                            null,
                        )?.use { phones ->
                            if (phones.moveToFirst()) {
                                phone = phones.getString(0)?.replace(Regex("[^\\d+]"), "").orEmpty()
                            }
                        }
                    }
                }
            }
        }
        return if (name.isBlank()) null else PhoneContact(name, phone)
    }
}
