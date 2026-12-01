package com.bolokhata.app.ui

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material3.AssistChip
import androidx.compose.material3.BottomSheetDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.R
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.Intents
import com.bolokhata.app.data.LedgerStore
import com.bolokhata.app.i18n.Lang
import com.bolokhata.app.i18n.Tr
import com.bolokhata.app.voice.SpeechController
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VoiceSheet(
    controller: BoloController,
    speech: SpeechController,
    store: LedgerStore,
    settings: AppSettings,
    tr: Tr,
    lang: Lang,
    onDismiss: () -> Unit,
    onOpenTab: (MainTab) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val trRef = rememberUpdatedState(tr)
    val snapshot by store.snapshot.collectAsStateWithLifecycle()
    val appState by settings.state.collectAsStateWithLifecycle()

    var draft by remember { mutableStateOf("") }
    val session = remember {
        VoiceSession(
            speech = speech,
            onText = { text, handsFree -> controller.handle(text, "voice", handsFree, trRef.value) },
            message = { code -> errorMessage(code, trRef.value) },
        )
    }

    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(snapshot.undoUntil) {
        while (snapshot.undoUntil > System.currentTimeMillis()) {
            now = System.currentTimeMillis()
            delay(400)
        }
        now = System.currentTimeMillis()
    }

    val permissionGranted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.RECORD_AUDIO,
    ) == PackageManager.PERMISSION_GRANTED

    val micLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            session.start(lang.speechTag, session.handsFree)
        } else {
            settings.setHandsFree(false)
            session.syncHandsFree(false)
            session.showError(trRef.value.s("mic.permission"))
        }
    }

    LaunchedEffect(Unit) {
        // Honour the saved hands-free preference instead of always starting in push-to-talk.
        session.syncHandsFree(appState.handsFree)
        if (permissionGranted) session.start(lang.speechTag, appState.handsFree)
    }
    DisposableEffect(Unit) {
        onDispose { session.stop() }
    }

    fun beginListening() {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED
        ) {
            session.start(lang.speechTag, session.handsFree)
        } else {
            micLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    val undoSeconds = if (snapshot.undoUntil > now) {
        (((snapshot.undoUntil - now) / 1000.0).toInt() + 1).coerceAtLeast(1)
    } else 0

    ModalBottomSheet(
        onDismissRequest = {
            session.stop()
            onDismiss()
        },
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface,
        dragHandle = { BottomSheetDefaults.DragHandle() },
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.weight(1f)) {
                    Text(tr.s("composer.title"), style = MaterialTheme.typography.titleLarge)
                    Text(
                        if (session.listening) tr.s("composer.listening") else tr.s("composer.tap"),
                        style = MaterialTheme.typography.bodySmall,
                        color = if (session.listening) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        tr.s("composer.handsFree"),
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.width(6.dp))
                    Switch(
                        checked = session.handsFree,
                        onCheckedChange = { on ->
                            settings.setHandsFree(on)
                            when {
                                !on -> session.toggleHandsFree(false)
                                permissionGranted -> session.toggleHandsFree(true)
                                else -> {
                                    session.syncHandsFree(true)
                                    micLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                }
                            }
                        },
                    )
                }
            }

            if (controller.pending != null) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.tertiaryContainer)
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        tr.joinOr(
                            when (val pending = controller.pending) {
                                is com.bolokhata.app.core.PendingIntent.Customer -> pending.candidates
                                is com.bolokhata.app.core.PendingIntent.Amount -> pending.candidates.map { com.bolokhata.app.core.formatQty(it) }
                                else -> emptyList()
                            },
                        ) + "?",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onTertiaryContainer,
                        modifier = Modifier.weight(1f),
                    )
                    TextButton(onClick = { controller.dismissPending() }) {
                        Text(tr.s("composer.dismiss"), style = MaterialTheme.typography.labelSmall)
                    }
                }
            }

            if (controller.replies.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                controller.replies.forEach { exchange -> ReplyCard(exchange, tr, onOpenTab) }
            }

            if (controller.lastUnparsed != null && appState.aiEnabled && appState.hasKey) {
                Spacer(Modifier.height(8.dp))
                if (controller.aiBusy) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                        Spacer(Modifier.width(8.dp))
                        Text(tr.s("composer.aiThinking"), style = MaterialTheme.typography.bodySmall)
                    }
                } else {
                    Button(
                        onClick = {
                            val text = controller.lastUnparsed
                            if (text != null) scope.launch { controller.askAi(text, tr) }
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.secondary,
                            contentColor = MaterialTheme.colorScheme.onSecondary,
                        ),
                    ) {
                        Text(tr.s("composer.ai"), style = MaterialTheme.typography.labelLarge)
                    }
                }
            }

            controller.aiMessage?.let { message ->
                Text(
                    message,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                    textAlign = TextAlign.Center,
                )
            }

            Spacer(Modifier.height(14.dp))
            if (session.interim.isNotBlank()) {
                Text(
                    "“${session.interim}”",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }

            MicButton(
                listening = session.listening,
                handsFree = session.handsFree,
                tr = tr,
                onTap = {
                    if (session.listening) {
                        if (session.handsFree) {
                            session.toggleHandsFree(false)
                            settings.setHandsFree(false)
                        } else {
                            session.stop()
                        }
                    } else {
                        beginListening()
                    }
                },
            )
            Spacer(Modifier.height(6.dp))
            Text(
                session.error ?: if (session.handsFree) tr.s("composer.handsFreeHint") else tr.s("composer.listenHint"),
                style = MaterialTheme.typography.bodySmall,
                color = if (session.error != null) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 8.dp),
            )

            if (undoSeconds > 0) {
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = { store.undo() }) {
                    Text("↺ " + tr.s("composer.undo") + "  ${undoSeconds}s")
                }
            }

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = draft,
                    onValueChange = { draft = it },
                    modifier = Modifier.weight(1f),
                    placeholder = { Text(tr.s("composer.placeholder"), style = MaterialTheme.typography.bodySmall) },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                )
                Spacer(Modifier.width(6.dp))
                IconButton(
                    onClick = {
                        val text = draft.trim()
                        if (text.isNotEmpty()) {
                            draft = ""
                            controller.handle(text, "tap", false, tr)
                        }
                    },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primary),
                ) {
                    Icon(
                        Icons.AutoMirrored.Rounded.Send,
                        contentDescription = tr.s("action.send"),
                        tint = MaterialTheme.colorScheme.onPrimary,
                    )
                }
            }

            Spacer(Modifier.height(10.dp))
            androidx.compose.foundation.lazy.LazyRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                val chips = listOf(
                    tr.s("chips.udhaar") to "Ramesh Sharma ke khaate mein 140 rupaye doodh aur chini likho",
                    tr.s("chips.correction") to "Sunita didi ka 200 nahi 250 rupaye jama kar lo",
                    tr.s("chips.restock") to "Kal ke liye 2 peti Fortune oil mangwana hai",
                    tr.s("chips.pending") to "Aaj kis kis ka udhaar baaki hai",
                    tr.s("chips.undo") to "Galti ho gayi, pichla hatao",
                )
                items(chips.size) { index ->
                    val (label, text) = chips[index]
                    AssistChip(
                        onClick = {
                            session.suspendListening()
                            controller.handle(text, "tap", false, tr)
                        },
                        label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                    )
                }
            }
        }
    }
}

@Composable
private fun MicButton(listening: Boolean, handsFree: Boolean, tr: Tr, onTap: () -> Unit) {
    val transition = rememberInfiniteTransition(label = "pulse")
    val scale by transition.animateFloat(
        initialValue = 1f,
        targetValue = if (listening) 1.22f else 1f,
        animationSpec = infiniteRepeatable(tween(800), RepeatMode.Reverse),
        label = "scale",
    )
    Box(contentAlignment = Alignment.Center) {
        Box(
            Modifier
                .size(108.dp)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .clip(CircleShape)
                .background(
                    if (listening) MaterialTheme.colorScheme.primary.copy(alpha = 0.18f)
                    else MaterialTheme.colorScheme.surfaceVariant,
                ),
        )
        Box(
            Modifier
                .size(84.dp)
                .clip(CircleShape)
                .background(if (listening) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh)
                .clickable(role = Role.Button, onClick = onTap),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                painter = painterResource(R.drawable.ic_mic),
                contentDescription = tr.s(if (listening) "composer.micStop" else "composer.micStart"),
                tint = if (listening) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.size(38.dp),
            )
            if (handsFree && listening) {
                Box(
                    Modifier
                        .align(Alignment.TopEnd)
                        .padding(12.dp)
                        .size(9.dp)
                        .clip(CircleShape)
                        .background(BrandGreen),
                )
            }
        }
    }
}

@Composable
private fun ReplyCard(exchange: Exchange, tr: Tr, onOpenTab: (MainTab) -> Unit) {
    val context = LocalContext.current
    val (container, accent) = when (exchange.tone) {
        Tone.OK -> MaterialTheme.colorScheme.primary.copy(alpha = 0.10f) to MaterialTheme.colorScheme.primary
        Tone.WARN -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.onErrorContainer
        Tone.ASK -> MaterialTheme.colorScheme.tertiaryContainer to MaterialTheme.colorScheme.onTertiaryContainer
    }
    Column(
        Modifier
            .fillMaxWidth()
            .padding(top = 8.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(container)
            .padding(12.dp),
    ) {
        Text(
            tr.s("composer.said") + ": " + exchange.you,
            style = MaterialTheme.typography.labelSmall,
            color = accent.copy(alpha = 0.85f),
        )
        Spacer(Modifier.height(4.dp))
        Text(exchange.reply, style = MaterialTheme.typography.bodyMedium, color = accent)
        exchange.action?.let { action ->
            Spacer(Modifier.height(6.dp))
            when (action) {
                is UiAction.OpenLedger -> TextButton(onClick = { onOpenTab(MainTab.LEDGER) }) {
                    Text(tr.s("reply.openLedger"), style = MaterialTheme.typography.labelMedium)
                }
                is UiAction.OpenRestock -> TextButton(onClick = { onOpenTab(MainTab.RESTOCK) }) {
                    Text(tr.s("reply.restockAction"), style = MaterialTheme.typography.labelMedium)
                }
                is UiAction.WhatsApp -> Button(
                    onClick = { Intents.whatsapp(context, action.link, action.text) },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = androidx.compose.ui.graphics.Color(0xFF1FA855)),
                ) {
                    Icon(
                        painter = painterResource(R.drawable.ic_whatsapp),
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(tr.s("reply.whatsappAction"), style = MaterialTheme.typography.labelMedium)
                }
            }
        }
    }
}
