plugins {
    id("com.android.application")
}

android {
    namespace = "com.ahmadhafi.saitamacoach"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.ahmadhafi.saitamacoach"
        minSdk = 26
        targetSdk = 35
        versionCode = 3
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
        debug {
            applicationIdSuffix = ""
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
