-keepattributes *Annotation*, InnerClasses, Signature
-dontnote kotlinx.serialization.**

-keepclassmembers class com.bolokhata.app.core.** {
    *** Companion;
    <fields>;
}
-keepclasseswithmembers class com.bolokhata.app.core.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep class com.bolokhata.app.core.**$$serializer { *; }
-keep,includedescriptorclasses class com.bolokhata.app.core.**$$serializer { *; }
