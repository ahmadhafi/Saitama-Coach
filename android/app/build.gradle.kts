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
        versionCode = 5
        versionName = "1.4.0"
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
