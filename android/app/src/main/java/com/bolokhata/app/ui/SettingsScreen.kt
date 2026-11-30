package com.bolokhata.app.ui

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.R
import com.bolokhata.app.ai.AiAssist
import com.bolokhata.app.ai.AiProvider
import com.bolokhata.app.core.formatDate
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.ContactsReader
import com.bolokhata.app.data.Intents
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.data.PhoneContact
import com.bolokhata.app.data.ThemeMode
import com.bolokhata.app.i18n.LANGUAGES
import com.bolokhata.app.i18n.Tr
import com.bolokhata.app.i18n.languageName
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun SettingsScreen(
    store: LedgerStore,
    settings: AppSettings,
    tr: Tr,
    onBack: () -> Unit,
    onLegal: (LegalTab) -> Unit,
) {
    val state by settings.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var message by remember { mutableStateOf<String?>(null) }
    var confirmClear by remember { mutableStateOf(false) }
    var contactsOpen by remember { mutableStateOf(false) }

    var keyDraft by remember { mutableStateOf("") }
    var showKey by remember { mutableStateOf(false) }
    var modelDraft by remember(state.providerId) { mutableStateOf(state.model) }
    var baseDraft by remember(state.providerId) { mutableStateOf(state.baseUrl) }
    var testStatus by remember { mutableStateOf<String?>(null) }
    var testing by remember { mutableStateOf(false) }

    val exportLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/json"),
    ) { uri ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openOutputStream(uri)?.use { stream ->
                    stream.write(store.exportJson().toByteArray(Charsets.UTF_8))
                }
            }.onSuccess { message = tr.s("settings.exported") }
                .onFailure { message = tr.s("settings.restoreFail") }
        }
    }

    val restoreLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument(),
    ) { uri ->
        if (uri != null) {
            val text = runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            }.getOrNull()
            if (text.isNullOrBlank()) {
                message = tr.s("settings.restoreFail")
            } else {
                runCatching { store.restore(text) }
                    .onSuccess { message = tr.s("settings.restoreOk", "n" to it) }
                    .onFailure { message = tr.s("settings.restoreFail") }
            }
        }
    }

    val pickContact = rememberLauncherForActivityResult(
        ActivityResultContracts.PickContact(),
    ) { uri ->
        if (uri != null) {
            val contact = ContactsReader.fromPicker(context, uri)
            if (contact != null) {
                store.addCustomer(contact.name, contact.phone.ifBlank { null })
                message = tr.s("contacts.added") + ": " + contact.name
            } else {
                message = tr.s("contacts.empty")
            }
        }
    }

    val contactsPermission = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) contactsOpen = true else message = tr.s("contacts.permissionDenied")
    }

    Column(
        Modifier
            .fillMaxSize()
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding(),
    ) {
        ScreenHeader(
            title = tr.s("settings.title"),
            subtitle = tr.s("settings.lede"),
            onBack = onBack,
        )

        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            // ---------------------------------------------------- appearance
            SectionCard {
                SectionTitle(tr.s("settings.appearance"))
                Spacer(Modifier.height(8.dp))
                Text(tr.s("settings.theme"), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(6.dp))
                SegmentedRow(
                    options = listOf(tr.s("theme.light"), tr.s("theme.dark"), tr.s("theme.system")),
                    selected = when (state.theme) {
                        ThemeMode.LIGHT -> 0
                        ThemeMode.DARK -> 1
                        ThemeMode.SYSTEM -> 2
                    },
                    onSelect = {
                        settings.setTheme(
                            when (it) {
                                0 -> ThemeMode.LIGHT
                                1 -> ThemeMode.DARK
                                else -> ThemeMode.SYSTEM
                            },
                        )
                    },
                )
                Spacer(Modifier.height(12.dp))
                Text(tr.s("settings.language"), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(6.dp))
                SegmentedRow(
                    options = LANGUAGES.map { languageName(it) },
                    selected = LANGUAGES.indexOf(state.lang),
                    onSelect = { settings.setLang(LANGUAGES[it]) },
                )
            }

            // --------------------------------------------------------- voice
            SectionCard {
                SectionTitle(tr.s("settings.voice"))
                SettingsRow(
                    title = tr.s("settings.voiceOn"),
                    note = tr.s("settings.voiceNote"),
                    trailing = {
                        Switch(
                            checked = state.voiceReplies,
                            onCheckedChange = { settings.setVoiceReplies(it) },
                        )
                    },
                )
            }

            // ------------------------------------------------------------ AI
            SectionCard {
                SectionTitle(tr.s("settings.aiTitle"))
                Text(
                    tr.s("settings.aiLede"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(8.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(AiProvider.entries.size) { index ->
                        val provider = AiProvider.entries[index]
                        FilterChip(
                            selected = provider.id == state.providerId,
                            onClick = {
                                settings.setProvider(provider)
                                testStatus = null
                            },
                            label = {
                                // A chip has a single compact line; the free-tier note sits below the row.
                                Text(provider.label, style = MaterialTheme.typography.labelMedium)
                            },
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    tr.s("settings.freeNote"),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = modelDraft,
                    onValueChange = { modelDraft = it },
                    label = { Text(tr.s("settings.model")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                )
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = baseDraft,
                    onValueChange = { baseDraft = it },
                    label = { Text(tr.s("settings.customBase")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                )
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = keyDraft,
                    onValueChange = { keyDraft = it },
                    label = { Text(tr.s("settings.key")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    visualTransformation = if (showKey) VisualTransformation.None else PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    trailingIcon = {
                        IconButton(onClick = { showKey = !showKey }) {
                            Icon(
                                painter = painterResource(
                                    if (showKey) R.drawable.ic_visibility_off else R.drawable.ic_visibility,
                                ),
                                contentDescription = null,
                            )
                        }
                    },
                    shape = RoundedCornerShape(12.dp),
                )
                if (state.hasKey) {
                    Text(
                        tr.s("settings.keySaved"),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.padding(top = 4.dp),
                    )
                }
                Text(
                    tr.s("settings.keyNote"),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )

                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Button(
                        onClick = {
                            settings.setModel(modelDraft)
                            settings.setBaseUrl(baseDraft)
                            // Show the effective fallback when the fields were left blank.
                            modelDraft = settings.state.value.model
                            baseDraft = settings.state.value.baseUrl
                            if (keyDraft.isNotBlank()) {
                                settings.setKey(keyDraft)
                                settings.setAiEnabled(true)
                                keyDraft = ""
                                testStatus = tr.s("settings.keySaved")
                            } else {
                                testStatus = tr.s("settings.saved")
                            }
                        },
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text(tr.s("settings.saveKey"), style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(
                        onClick = {
                            settings.setModel(modelDraft)
                            settings.setBaseUrl(baseDraft)
                            if (keyDraft.isNotBlank()) settings.setKey(keyDraft)
                            val key = keyDraft.ifBlank { settings.currentKey() }
                            if (key.isBlank()) {
                                testStatus = tr.s("ai.nokey")
                                return@OutlinedButton
                            }
                            testing = true
                            testStatus = null
                            val testModel = modelDraft.trim().ifBlank { state.provider.defaultModel }
                            val testBase = baseDraft.trim().ifBlank { state.provider.baseUrl }
                            scope.launch {
                                val result = runCatching {
                                    AiAssist.test(state.provider, testModel, testBase, key)
                                }
                                testing = false
                                testStatus = if (result.isSuccess) {
                                    tr.s("settings.testOk")
                                } else {
                                    tr.s("settings.testFail")
                                }
                            }
                        },
                        enabled = !testing,
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        if (testing) {
                            CircularProgressIndicator(Modifier.size(14.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(6.dp))
                        }
                        Text(tr.s(if (testing) "settings.testing" else "settings.testKey"), style = MaterialTheme.typography.labelMedium)
                    }
                }
                Spacer(Modifier.height(4.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    TextButton(onClick = {
                        Intents.openUrl(context, state.provider.keyUrl, tr.s("action.openFailed"))
                    }) {
                        Text(tr.s("settings.getKey"), style = MaterialTheme.typography.labelMedium)
                    }
                    if (state.hasKey) {
                        TextButton(onClick = {
                            settings.removeKey()
                            testStatus = null
                        }) {
                            Text(
                                tr.s("settings.removeKey"),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.error,
                            )
                        }
                    }
                }
                testStatus?.let {
                    Text(
                        it,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Spacer(Modifier.height(6.dp))
                SettingsRow(
                    title = tr.s("settings.aiEnable"),
                    note = tr.s("settings.aiEnableNote"),
                    trailing = {
                        Switch(
                            checked = state.aiEnabled,
                            onCheckedChange = { settings.setAiEnabled(it) },
                        )
                    },
                )
                Text(
                    tr.s("settings.aiPrivacy"),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            // ------------------------------------------------------ contacts
            SectionCard {
                SectionTitle(tr.s("settings.contactsTitle"))
                Text(
                    tr.s("settings.contactsLede"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = { pickContact.launch(null) },
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text(tr.s("settings.importContacts"), style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(
                        onClick = { contactsPermission.launch(Manifest.permission.READ_CONTACTS) },
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text(tr.s("settings.importAll"), style = MaterialTheme.typography.labelMedium)
                    }
                }
                Text(
                    tr.s("contacts.permissionBody"),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }

            // ---------------------------------------------------------- data
            SectionCard {
                SectionTitle(tr.s("settings.data"))
                SettingsRow(
                    title = tr.s("settings.export"),
                    note = tr.s("settings.exportNote"),
                    onClick = { exportLauncher.launch(store.exportFileName()) },
                )
                SettingsRow(
                    title = tr.s("settings.restore"),
                    note = tr.s("settings.restoreNote"),
                    onClick = { restoreLauncher.launch(arrayOf("application/json", "text/plain", "*/*")) },
                )
                Spacer(Modifier.height(4.dp))
                OutlinedButton(
                    onClick = { confirmClear = true },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) {
                    Text(tr.s("settings.clear"))
                }
                Text(
                    tr.s("settings.clearNote"),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }

            // ------------------------------------------------------- consent
            SectionCard {
                SectionTitle(tr.s("settings.legal"))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(onClick = { onLegal(LegalTab.PRIVACY) }, shape = RoundedCornerShape(12.dp)) {
                        Text(tr.s("legal.privacy"), style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(onClick = { onLegal(LegalTab.TERMS) }, shape = RoundedCornerShape(12.dp)) {
                        Text(tr.s("legal.terms"), style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(onClick = { onLegal(LegalTab.SAFETY) }, shape = RoundedCornerShape(12.dp)) {
                        Text(tr.s("legal.safety"), style = MaterialTheme.typography.labelMedium)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text(
                    if (state.consentAt != null) {
                        tr.s("settings.consentAt", "date" to formatDate(state.consentAt!!))
                    } else {
                        tr.s("settings.consentNone")
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            // --------------------------------------------------- permissions
            SectionCard {
                SectionTitle(tr.s("settings.permissions"))
                PermissionRow(tr.s("settings.permMic"))
                PermissionRow(tr.s("settings.permContacts"))
                PermissionRow(tr.s("settings.permNet"))
                Spacer(Modifier.height(6.dp))
                TextButton(onClick = { settings.setOnboarded(false) }) {
                    Text(tr.s("settings.resetOnboarding"), style = MaterialTheme.typography.labelMedium)
                }
            }

            message?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.10f), RoundedCornerShape(10.dp))
                        .padding(10.dp),
                )
            }

            Text(
                tr.s("settings.about"),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 10.dp),
            )
            Spacer(Modifier.height(24.dp))
        }
    }

    if (confirmClear) {
        AlertDialog(
            onDismissRequest = { confirmClear = false },
            title = { Text(tr.s("dialog.deleteTitle")) },
            text = { Text(tr.s("settings.clearConfirm")) },
            confirmButton = {
                TextButton(onClick = {
                    store.clearAll()
                    confirmClear = false
                    message = tr.s("settings.cleared")
                }) {
                    Text(tr.s("action.delete"), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmClear = false }) { Text(tr.s("action.cancel")) }
            },
        )
    }

    if (contactsOpen) {
        ContactsDialog(
            store = store,
            tr = tr,
            onClose = { contactsOpen = false },
        )
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(text, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
}

@Composable
private fun PermissionRow(text: String) {
    Row(Modifier.padding(vertical = 3.dp)) {
        Text("•", color = MaterialTheme.colorScheme.primary, modifier = Modifier.width(12.dp))
        Text(
            text,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun ContactsDialog(store: LedgerStore, tr: Tr, onClose: () -> Unit) {
    val context = LocalContext.current
    var contacts by remember { mutableStateOf<List<PhoneContact>?>(null) }
    var search by remember { mutableStateOf("") }
    var added by remember { mutableStateOf(0) }

    LaunchedEffect(Unit) {
        // Reading the address book is blocking; keep it off the main thread.
        contacts = withContext(Dispatchers.IO) { ContactsReader.read(context) }
    }

    // Recomputed on every pass so a just-added contact shows "already in the ledger".
    val existing = store.graph.customers.associateBy { it.name.lowercase() }
    val filtered = remember(contacts, search) {
        val list = contacts.orEmpty()
        if (search.isBlank()) list
        else list.filter {
            it.name.contains(search, ignoreCase = true) || it.phone.contains(search)
        }
    }

    androidx.compose.ui.window.Dialog(
        onDismissRequest = onClose,
        properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize().statusBarsPadding()) {
                ScreenHeader(
                    title = tr.s("contacts.title"),
                    subtitle = if (added > 0) tr.s("settings.contactsCount", "n" to added) else null,
                    onBack = onClose,
                )
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    placeholder = { Text(tr.s("contacts.search")) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                )
                Spacer(Modifier.height(8.dp))
                when {
                    contacts == null -> Box(
                        Modifier.fillMaxSize(),
                        contentAlignment = Alignment.Center,
                    ) {
                        CircularProgressIndicator()
                    }
                    filtered.isEmpty() -> EmptyState(tr.s("contacts.empty"), tr.s("contacts.permissionBody"))
                    else -> LazyColumn(
                        Modifier.fillMaxSize(),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        // Duplicate contacts share name+phone, so no key here.
                        items(filtered) { contact ->
                            val already = existing.containsKey(contact.name.lowercase())
                            SectionCard {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(contact.name, style = MaterialTheme.typography.bodyLarge)
                                        Text(
                                            contact.phone,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                    if (already) {
                                        Pill(
                                            tr.s("contacts.already"),
                                            MaterialTheme.colorScheme.surfaceVariant,
                                            MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    } else {
                                        Button(
                                            onClick = {
                                                store.addCustomer(contact.name, contact.phone.ifBlank { null })
                                                added += 1
                                            },
                                            shape = RoundedCornerShape(10.dp),
                                        ) {
                                            Text(tr.s("contacts.add"), style = MaterialTheme.typography.labelMedium)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
