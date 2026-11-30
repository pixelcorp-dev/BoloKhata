package com.bolokhata.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.bolokhata.app.R
import com.bolokhata.app.data.AppSettings
import com.bolokhata.app.data.ThemeMode
import com.bolokhata.app.i18n.LANGUAGES
import com.bolokhata.app.i18n.Lang
import com.bolokhata.app.i18n.Tr
import com.bolokhata.app.i18n.languageName
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding

@Composable
fun WelcomeScreen(
    settings: AppSettings,
    tr: Tr,
    onStart: () -> Unit,
    onIntro: () -> Unit,
    onLegal: (LegalTab) -> Unit,
) {
    val state by settings.state.collectAsStateWithLifecycle()
    var agreed by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 20.dp),
    ) {
        Spacer(Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            BrandMark(40.dp)
            Spacer(Modifier.width(10.dp))
            Column {
                Text("BoloKhata", style = MaterialTheme.typography.titleLarge)
                Text(tr.s("app.tagline"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        Spacer(Modifier.height(20.dp))
        Text(
            tr.s("lang.choose").uppercase(),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            letterSpacing = 1.sp,
        )
        Spacer(Modifier.height(6.dp))
        SegmentedRow(
            options = LANGUAGES.map { languageName(it) },
            selected = LANGUAGES.indexOf(state.lang),
            onSelect = { settings.setLang(LANGUAGES[it]) },
        )

        Spacer(Modifier.height(14.dp))
        Text(
            tr.s("welcome.theme").uppercase(),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            letterSpacing = 1.sp,
        )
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

        Spacer(Modifier.height(26.dp))
        Text(
            tr.s("welcome.eyebrow").uppercase(),
            style = MaterialTheme.typography.labelMedium,
            color = BrandGreen,
            letterSpacing = 1.2.sp,
        )
        Spacer(Modifier.height(6.dp))
        Text(tr.s("welcome.title"), style = MaterialTheme.typography.displaySmall)
        Spacer(Modifier.height(10.dp))
        Text(
            tr.s("welcome.body"),
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(10.dp))
        TextButton(onClick = onIntro, contentPadding = androidx.compose.foundation.layout.PaddingValues(0.dp)) {
            Text(tr.s("welcome.howItWorks") + "  →", color = MaterialTheme.colorScheme.primary)
        }

        Spacer(Modifier.height(16.dp))
        HeroArt()
        Spacer(Modifier.height(18.dp))

        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            PointRow("welcome.p1t", "welcome.p1d", BrandGreen, tr)
            PointRow("welcome.p2t", "welcome.p2d", BrandIndigo, tr)
            PointRow("welcome.p3t", "welcome.p3d", BrandAmber, tr)
        }

        Spacer(Modifier.height(24.dp))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(MaterialTheme.colorScheme.surface)
                .clickable { agreed = !agreed }
                .padding(12.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Checkbox(checked = agreed, onCheckedChange = { agreed = it })
            Column(Modifier.padding(top = 10.dp)) {
                Text(tr.s("welcome.consent"), style = MaterialTheme.typography.bodyMedium)
            }
        }
        if (!agreed) {
            Text(
                tr.s("welcome.consentHint"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(start = 12.dp, top = 6.dp),
            )
        }

        Spacer(Modifier.height(14.dp))
        Button(
            onClick = onStart,
            enabled = agreed,
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
        ) {
            Text(tr.s("welcome.cta"), style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.width(8.dp))
            Text("→")
        }

        Spacer(Modifier.height(10.dp))
        Text(
            tr.s("welcome.note"),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            LegalLink(tr.s("legal.privacy")) { onLegal(LegalTab.PRIVACY) }
            Text(" · ", color = MaterialTheme.colorScheme.onSurfaceVariant)
            LegalLink(tr.s("legal.terms")) { onLegal(LegalTab.TERMS) }
            Text(" · ", color = MaterialTheme.colorScheme.onSurfaceVariant)
            LegalLink(tr.s("legal.safety")) { onLegal(LegalTab.SAFETY) }
        }
        Spacer(Modifier.height(28.dp))
    }
}

@Composable
private fun LegalLink(text: String, onClick: () -> Unit) {
    Text(
        text,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier
            .clickable(onClick = onClick)
            .padding(vertical = 4.dp, horizontal = 2.dp),
    )
}

@Composable
private fun PointRow(titleKey: String, bodyKey: String, dot: Color, tr: Tr) {
    Row(verticalAlignment = Alignment.Top) {
        Box(
            Modifier
                .padding(top = 6.dp)
                .size(8.dp)
                .clip(CircleShape)
                .background(dot),
        )
        Spacer(Modifier.width(10.dp))
        Column {
            Text(tr.s(titleKey), style = MaterialTheme.typography.titleSmall)
            Text(
                tr.s(bodyKey),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/** Decorative shop counter, mic and money — drawn with Compose shapes. */
@Composable
fun HeroArt(modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(180.dp)
            .clip(RoundedCornerShape(24.dp))
            .background(
                Brush.linearGradient(
                    listOf(
                        colors.primary.copy(alpha = 0.18f),
                        colors.surfaceVariant,
                        BrandIndigo.copy(alpha = 0.18f),
                    ),
                ),
            ),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier
                    .size(86.dp)
                    .clip(CircleShape)
                    .background(colors.primary.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(colors.primary),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        painter = painterResource(R.drawable.ic_mic),
                        contentDescription = null,
                        tint = colors.onPrimary,
                        modifier = Modifier.size(32.dp),
                    )
                }
            }
            Spacer(Modifier.width(18.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    val heights = listOf(12, 24, 34, 20, 28, 14, 22)
                    heights.forEach { h ->
                        Box(
                            Modifier
                                .width(6.dp)
                                .height(h.dp)
                                .clip(RoundedCornerShape(3.dp))
                                .background(if (h > 24) BrandGreen else colors.onSurface.copy(alpha = 0.55f)),
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Coin()
                    Coin(BrandAmber)
                    Coin(BrandIndigo)
                }
            }
        }
    }
}

@Composable
private fun Coin(color: Color = Color(0xFFF2C14E)) {
    Box(
        Modifier
            .size(26.dp)
            .clip(CircleShape)
            .background(color.copy(alpha = 0.25f)),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier
                .size(18.dp)
                .clip(CircleShape)
                .background(color),
            contentAlignment = Alignment.Center,
        ) {
            Text("₹", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color(0xFF2A1F05))
        }
    }
}

@Composable
fun IntroScreen(
    tr: Tr,
    onBack: () -> Unit,
    onStart: () -> Unit,
    onLegal: (LegalTab) -> Unit,
) {
    Column(
        Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing),
    ) {
        ScreenHeader(
            title = tr.s("intro.live"),
            subtitle = "BoloKhata",
            onBack = onBack,
        )
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp),
        ) {
            Spacer(Modifier.height(8.dp))
            Text(
                tr.s("intro.eyebrow").uppercase(),
                style = MaterialTheme.typography.labelMedium,
                color = BrandGreen,
                letterSpacing = 1.2.sp,
            )
            Spacer(Modifier.height(6.dp))
            // Read the theme colour in composable scope; buildAnnotatedString is not composable.
            val introAccent = MaterialTheme.colorScheme.primary
            Text(
                buildAnnotatedString {
                    append(tr.s("intro.h1a"))
                    withStyle(SpanStyle(color = introAccent, fontWeight = FontWeight.Bold)) {
                        append(tr.s("intro.h1e"))
                    }
                    append(tr.s("intro.h1b"))
                },
                style = MaterialTheme.typography.headlineMedium,
            )
            Spacer(Modifier.height(10.dp))
            Text(
                tr.s("intro.body"),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Spacer(Modifier.height(18.dp))
            SectionCard {
                Text(tr.s("intro.problemTitle"), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.tertiary)
                Spacer(Modifier.height(4.dp))
                Text(tr.s("intro.problemBody"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.height(10.dp))
            SectionCard {
                Text(tr.s("intro.answerTitle"), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                Spacer(Modifier.height(4.dp))
                Text(tr.s("intro.answerBody"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }

            Spacer(Modifier.height(20.dp))
            LiveDemo(tr)

            Spacer(Modifier.height(24.dp))
            Text(tr.s("intro.featuresTitle"), style = MaterialTheme.typography.headlineSmall)
            Text(
                tr.s("intro.featuresLede"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(12.dp))
            val features = listOf(
                Triple("intro.f1t", "intro.f1d", BrandGreen),
                Triple("intro.f2t", "intro.f2d", BrandIndigo),
                Triple("intro.f3t", "intro.f3d", BrandAmber),
                Triple("intro.f4t", "intro.f4d", BrandGreen),
                Triple("intro.f5t", "intro.f5d", BrandIndigo),
                Triple("intro.f6t", "intro.f6d", BrandAmber),
            )
            features.chunked(2).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    row.forEach { (title, body, accent) ->
                        SectionCard(modifier = Modifier.weight(1f)) {
                            Box(
                                Modifier
                                    .size(8.dp)
                                    .clip(CircleShape)
                                    .background(accent),
                            )
                            Spacer(Modifier.height(8.dp))
                            Text(tr.s(title), style = MaterialTheme.typography.titleSmall)
                            Spacer(Modifier.height(3.dp))
                            Text(
                                tr.s(body),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
                Spacer(Modifier.height(10.dp))
            }

            Spacer(Modifier.height(10.dp))
            Text(tr.s("intro.usefulTitle"), style = MaterialTheme.typography.headlineSmall)
            Text(
                tr.s("intro.usefulLede"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(10.dp))
            listOf("intro.u1t" to "intro.u1d", "intro.u2t" to "intro.u2d", "intro.u3t" to "intro.u3d", "intro.u4t" to "intro.u4d")
                .forEach { (title, body) ->
                    Row(Modifier.padding(vertical = 6.dp), verticalAlignment = Alignment.Top) {
                        Icon(
                            Icons.Rounded.Check,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier
                                .padding(top = 2.dp)
                                .size(16.dp),
                        )
                        Spacer(Modifier.width(8.dp))
                        Column {
                            Text(tr.s(title), style = MaterialTheme.typography.titleSmall)
                            Text(
                                tr.s(body),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }

            Spacer(Modifier.height(16.dp))
            SectionCard(container = MaterialTheme.colorScheme.primary.copy(alpha = 0.10f)) {
                Text(tr.s("intro.privacyTitle"), style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(4.dp))
                Text(tr.s("intro.privacyBody"), style = MaterialTheme.typography.bodySmall)
                Spacer(Modifier.height(6.dp))
                LegalLink(tr.s("intro.privacyLink")) { onLegal(LegalTab.PRIVACY) }
            }

            Spacer(Modifier.height(18.dp))
            Button(
                onClick = onStart,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(16.dp),
            ) {
                Text(tr.s("intro.cta"))
            }
            Spacer(Modifier.height(8.dp))
            Text(
                tr.s("intro.ctaNote"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.fillMaxWidth(),
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun LiveDemo(tr: Tr) {
    var input by remember { mutableStateOf("") }
    var shown by remember { mutableStateOf("") }
    val samples = listOf("intro.sample1", "intro.sample2", "intro.sample3", "intro.sample4", "intro.sample5")
    val view = remember(shown, tr.lang) {
        if (shown.isBlank()) null else buildDemo(shown, tr)
    }

    SectionCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Pill(tr.s("intro.live"), BrandGreen.copy(alpha = 0.16f), MaterialTheme.colorScheme.primary)
        }
        Spacer(Modifier.height(8.dp))
        Text(tr.s("intro.demoTitle"), style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(tr.s("intro.demoNote"), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(10.dp))
        androidx.compose.material3.OutlinedTextField(
            value = input,
            onValueChange = {
                input = it
                shown = it
            },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text(tr.s("intro.demoPlaceholder"), style = MaterialTheme.typography.bodySmall) },
            shape = RoundedCornerShape(14.dp),
        )
        Spacer(Modifier.height(8.dp))
        Text(
            tr.s("intro.demoSamples"),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(4.dp))
        androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            items(samples.size) { index ->
                androidx.compose.material3.AssistChip(
                    onClick = {
                        input = tr.s(samples[index])
                        shown = tr.s(samples[index])
                    },
                    label = {
                        Text(
                            tr.s(samples[index]),
                            style = MaterialTheme.typography.labelSmall,
                            maxLines = 1,
                            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                        )
                    },
                )
            }
        }

        if (view == null) {
            Spacer(Modifier.height(8.dp))
            Text(
                tr.s("intro.empty"),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            Spacer(Modifier.height(12.dp))
            Box(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .padding(12.dp),
            ) {
                Column {
                    Text(
                        tr.s("intro.understood"),
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(view.headline, style = MaterialTheme.typography.titleMedium)
                    view.fields.forEach { (label, value) ->
                        Row(Modifier.padding(top = 4.dp)) {
                            Text(
                                label,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.weight(1f),
                            )
                            Text(value, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    if (view.note != null) {
                        Spacer(Modifier.height(8.dp))
                        Text(view.note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (view.reminder != null) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            tr.s("intro.result.reminder"),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Spacer(Modifier.height(2.dp))
                        Box(
                            Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(MaterialTheme.colorScheme.surface)
                                .padding(8.dp),
                        ) {
                            Text(view.reminder, style = MaterialTheme.typography.bodySmall, maxLines = 8)
                        }
                    }
                }
            }
        }
    }
}

private data class DemoView(
    val headline: String,
    val fields: List<Pair<String, String>>,
    val note: String? = null,
    val reminder: String? = null,
)

private fun buildDemo(text: String, tr: Tr): DemoView {
    val commands = com.bolokhata.app.core.parseCommands(text, emptyList(), tr)
    val first = commands.firstOrNull() ?: return DemoView(tr.s("intro.type.ignored"), emptyList(), tr.s("intro.empty"))
    return when (first) {
        is com.bolokhata.app.core.Command.Log -> {
            val demo = com.bolokhata.app.core.applyDemo(com.bolokhata.app.core.emptyGraph(), first)
            val customer = demo.customer
            val view = if (customer != null) {
                com.bolokhata.app.core.customerView(demo.graph, customer)
            } else null
            val fields = mutableListOf<Pair<String, String>>()
            fields.add(tr.s("intro.field.type") to tr.s(if (first.direction == "udhaar") "intro.type.udhaar" else "intro.type.jama"))
            fields.add(tr.s("intro.field.customer") to first.customerName)
            fields.add(tr.s("intro.field.amount") to com.bolokhata.app.core.rupees(first.amount))
            if (first.items.isNotEmpty()) fields.add(tr.s("intro.field.items") to first.items.joinToString(", "))
            if (first.corrected) fields.add(tr.s("intro.field.type") to "“200 nahi 250” → 250")
            val note = if (view != null && view.balance > 0) {
                tr.s("intro.result.balance") + ": " + com.bolokhata.app.core.rupees(view.balance)
            } else if (view != null && view.advance > 0) {
                tr.s("intro.result.advance") + ": " + com.bolokhata.app.core.rupees(view.advance)
            } else null
            DemoView(
                headline = tr.s(if (first.direction == "udhaar") "intro.type.udhaar" else "intro.type.jama") +
                    " · " + com.bolokhata.app.core.rupees(first.amount),
                fields = fields,
                note = note,
                // A reminder only makes sense when something is actually due.
                reminder = view?.takeIf { it.balance > 0 }?.let { com.bolokhata.app.core.reminderMessage(it, tr) },
            )
        }

        is com.bolokhata.app.core.Command.Restock -> DemoView(
            headline = tr.s("intro.type.restock"),
            fields = listOf(
                tr.s("intro.field.name") to first.name,
                tr.s("intro.field.qty") to com.bolokhata.app.core.formatQty(first.qty) + " " + first.unit,
            ),
            note = tr.s("intro.result.restock"),
        )

        is com.bolokhata.app.core.Command.Query -> DemoView(
            headline = tr.s("intro.type.query"),
            fields = if (first.customerName != null) {
                listOf(tr.s("intro.field.customer") to first.customerName!!)
            } else emptyList(),
            note = tr.s("intro.result.query"),
        )

        com.bolokhata.app.core.Command.Undo -> DemoView(
            headline = tr.s("intro.type.undo"),
            fields = emptyList(),
            note = tr.s("intro.result.undo"),
        )

        is com.bolokhata.app.core.Command.Clarify -> DemoView(
            headline = tr.s("intro.type.clarify"),
            fields = listOf(tr.s("intro.field.type") to first.question),
            note = tr.s("intro.result.clarify"),
        )

        is com.bolokhata.app.core.Command.Ignored -> DemoView(
            headline = tr.s("intro.type.ignored"),
            fields = emptyList(),
            note = first.reason,
        )
    }
}
