package com.bolokhata.app.ui

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.sp
import com.bolokhata.app.data.ThemeMode

val BrandGreen = Color(0xFF12C22B)
val BrandGreenDark = Color(0xFF0B8F1E)
val BrandIndigo = Color(0xFF5C6392)
val BrandAmber = Color(0xFFE8862B)

private val DarkColors = darkColorScheme(
    primary = BrandGreen,
    onPrimary = Color(0xFF03140A),
    primaryContainer = Color(0xFF11401A),
    onPrimaryContainer = Color(0xFFBDF5C5),
    secondary = Color(0xFF9AA2D6),
    onSecondary = Color(0xFF141728),
    secondaryContainer = Color(0xFF2A2F4A),
    onSecondaryContainer = Color(0xFFDDE0FF),
    tertiary = Color(0xFFF0A45C),
    onTertiary = Color(0xFF2B1603),
    tertiaryContainer = Color(0xFF43280F),
    onTertiaryContainer = Color(0xFFFFDDBE),
    background = Color(0xFF08080A),
    onBackground = Color(0xFFF3F3F6),
    surface = Color(0xFF111114),
    onSurface = Color(0xFFF3F3F6),
    surfaceVariant = Color(0xFF1C1C22),
    onSurfaceVariant = Color(0xFFB9B9C4),
    outline = Color(0xFF3A3A44),
    outlineVariant = Color(0xFF26262E),
    error = Color(0xFFFF8A80),
    onError = Color(0xFF3A0900),
    errorContainer = Color(0xFF4A1310),
    onErrorContainer = Color(0xFFFFDAD6),
    surfaceContainerLow = Color(0xFF0E0E11),
    surfaceContainer = Color(0xFF131317),
    surfaceContainerHigh = Color(0xFF1A1A20),
    inverseSurface = Color(0xFFF3F3F6),
    inverseOnSurface = Color(0xFF141416),
)

private val LightColors = lightColorScheme(
    primary = BrandGreenDark,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD5F7DA),
    onPrimaryContainer = Color(0xFF04230A),
    secondary = Color(0xFF4A5182),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE3E5FA),
    onSecondaryContainer = Color(0xFF12162C),
    tertiary = Color(0xFF9A5717),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFE3C6),
    onTertiaryContainer = Color(0xFF2C1604),
    background = Color(0xFFF8F8F5),
    onBackground = Color(0xFF141416),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF141416),
    surfaceVariant = Color(0xFFEFEFEA),
    onSurfaceVariant = Color(0xFF51515C),
    outline = Color(0xFFC4C4CC),
    outlineVariant = Color(0xFFE2E2E0),
    error = Color(0xFFB3261E),
    onError = Color.White,
    errorContainer = Color(0xFFF9DEDC),
    onErrorContainer = Color(0xFF410E0B),
    surfaceContainerLow = Color(0xFFF2F2EE),
    surfaceContainer = Color(0xFFECECE8),
    surfaceContainerHigh = Color(0xFFE6E6E1),
    inverseSurface = Color(0xFF1A1A1C),
    inverseOnSurface = Color(0xFFF3F3F6),
)

private val BoloTypography = Typography(
    displaySmall = TextStyle(fontSize = 32.sp, lineHeight = 38.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp),
    headlineMedium = TextStyle(fontSize = 26.sp, lineHeight = 32.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.3).sp),
    headlineSmall = TextStyle(fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.SemiBold),
    titleLarge = TextStyle(fontSize = 19.sp, lineHeight = 25.sp, fontWeight = FontWeight.SemiBold),
    titleMedium = TextStyle(fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.SemiBold),
    titleSmall = TextStyle(fontSize = 14.sp, lineHeight = 19.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 21.sp),
    bodySmall = TextStyle(fontSize = 12.5.sp, lineHeight = 18.sp),
    labelLarge = TextStyle(fontSize = 14.sp, lineHeight = 19.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium),
    labelSmall = TextStyle(fontSize = 11.sp, lineHeight = 14.sp, fontWeight = FontWeight.Medium),
).let { base ->
    // Keep the three-line metric text readable on small shop counters.
    base.copy(
        bodyMedium = base.bodyMedium.copy(lineHeightStyle = LineHeightStyle.Default),
    )
}

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

@Composable
fun BoloTheme(mode: ThemeMode, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    // The app theme can differ from the system theme, so the status/navigation
    // bar icon tint must follow the app's scheme or it turns invisible.
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = view.context.findActivity()?.window ?: return@SideEffect
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !dark
                isAppearanceLightNavigationBars = !dark
            }
        }
    }
    MaterialTheme(
        colorScheme = if (dark) DarkColors else LightColors,
        typography = BoloTypography,
        content = content,
    )
}
