name: JARVIS APK
on:
  workflow_dispatch:
  push:
    branches: [main]
jobs:
  derle:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - name: Proje olustur
        run: |
          npx --yes create-expo-app@latest jarvis --template blank-typescript
          cp App.tsx deviceProfile.ts jarvis/
          cd jarvis
          npx expo install react-native-device-info
          node -e "const f=require('fs');const a=JSON.parse(f.readFileSync('app.json'));a.expo.name='JARVIS';a.expo.android={...(a.expo.android||{}),package:'com.jarvis.mobil'};f.writeFileSync('app.json',JSON.stringify(a,null,2))"
          npx expo prebuild --platform android
      - name: APK derle
        working-directory: jarvis/android
        run: ./gradlew assembleRelease
      - uses: actions/upload-artifact@v4
        with:
          name: jarvis-apk
          path: jarvis/android/app/build/outputs/apk/release/*.apk
