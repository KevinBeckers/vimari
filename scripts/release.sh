#!/bin/bash
# Builds, signs and notarizes Vimari Plus, the result is a zip in build/ that opens on any Mac.
#
# Needs, once:
# - a "Developer ID Application" certificate, from Xcode > Settings > Accounts > Manage Certificates
# - credentials for Apple's notary service, which asks for an app-specific password:
#   xcrun notarytool store-credentials vimari-notary --team-id 72665V8HB6
set -euo pipefail
cd "$(dirname "$0")/.."

team=72665V8HB6
profile=vimari-notary
build=$PWD/build
app="$build/Build/Products/Release/Vimari Plus.app"

security find-identity -v -p codesigning | grep -q "Developer ID Application: .*($team)" ||
    { echo "No Developer ID Application certificate for team $team, see the top of this script." >&2; exit 1; }
xcrun notarytool history --keychain-profile "$profile" > /dev/null ||
    { echo "No working notary credentials, see the top of this script." >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first." >&2; exit 1; }

# Without the injected entitlements, they allow debugging and Apple refuses that.
xcodebuild -project Vimari.xcodeproj -scheme Vimari -configuration Release -derivedDataPath "$build" \
    -destination generic/platform=macOS -quiet \
    CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="Developer ID Application" DEVELOPMENT_TEAM="$team" \
    CODE_SIGN_INJECT_BASE_ENTITLEMENTS=NO OTHER_CODE_SIGN_FLAGS=--timestamp clean build
codesign --verify --deep --strict "$app"

version=$(defaults read "$app/Contents/Info" CFBundleShortVersionString)
zip="$build/Vimari-Plus-$version.zip"
ditto -c -k --keepParent "$app" "$zip"
xcrun notarytool submit "$zip" --keychain-profile "$profile" --wait
xcrun stapler staple "$app"
spctl --assess --type execute --verbose "$app"

# Again, now with the notarization ticket in the app.
rm "$zip"
ditto -c -k --keepParent "$app" "$zip"

# Safari also lists the extension of the build, next to the installed one.
pluginkit -r "$app/Contents/PlugIns/Vimari Extension.appex"
rm -r "$app"
shasum -a 256 "$zip"
