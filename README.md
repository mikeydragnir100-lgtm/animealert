# 📱 Build APK AnimeAlert

## 🚀 Méthode 1 : Android Studio (recommandée)

### Prérequis
- [Node.js](https://nodejs.org/) (v18+)
- [Android Studio](https://developer.android.com/studio)
- Java JDK 17

### Étapes
```bash
# 1. Installer les dépendances
npm install

# 2. Ajouter la plateforme Android
npx cap add android

# 3. Synchroniser les fichiers web
npx cap sync android

# 4. Ouvrir dans Android Studio
npx cap open android
```

Dans Android Studio :
1. Attendre la fin de l'indexation Gradle
2. Menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**
3. L'APK se trouve dans : `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🚀 Méthode 2 : Ligne de commande uniquement

```bash
npm install
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

L'APK sera dans : `android/app/build/outputs/apk/debug/`

---

## 🚀 Méthode 3 : APK signé (pour publication)

```bash
cd android
./gradlew assembleRelease
```

⚠️ Nécessite un fichier `keystore` pour signer l'app.

---

## 🌐 Méthode 4 : Sans Android Studio (en ligne)

Utilise [PWABuilder.com](https://www.pwabuilder.com/) :
1. Héberge le dossier `www` sur GitHub Pages ou Netlify
2. Entre l'URL sur PWABuilder
3. Clique sur **Package for stores → Android**
4. Télécharge l'APK généré automatiquement

---

## 🎨 Icône

Place dans `www/` :
- `icon-192.png` (192x192 px)
- `icon-512.png` (512x512 px)

Tu peux générer ces icônes sur [favicon.io](https://favicon.io/) ou [realfavicongenerator.net](https://realfavicongenerator.net/).