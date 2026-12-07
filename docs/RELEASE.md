# Stillbloom release guide

How to verify, build and ship Stillbloom, and how to investigate problems without ever seeing what someone wrote.

## 1. Checks before every release

Run from the project root (npm; dependencies install with `--legacy-peer-deps`):

| Check | Command | Must show |
|---|---|---|
| Install from lockfile | `npm ci --legacy-peer-deps` | no errors |
| Types | `npx tsc --noEmit` | no output |
| Lint | `npx expo lint` | no warnings |
| Tests | `npx jest` | all pass (the performance test is skipped) |
| Performance | `PERF=1 npx jest src/test/perf.test.ts` | timings printed (synthetic 5-year history) |
| Expo health | `npx expo-doctor` | 20/20 |
| Production bundle | `npx expo export --platform ios --output-dir /tmp/export` | `Exported` |
| Native config | `CI=1 npx expo prebuild -p ios --no-install`, inspect `ios/`, then `rm -rf ios` and `git checkout package.json` | see section 2 |

CI runs the first five on every push (`.github/workflows/ci.yml`).

## 2. Native configuration to confirm (from prebuild)

- Bundle ID `com.sumeyraaltuntas.stillbloom`, version from `app.json` (`1.0.0`), build number managed by EAS (`appVersionSource: remote`, `autoIncrement`).
- Entitlements: none. (Push is removed by `plugins/withoutPushEntitlement.js`; reminders are local only.)
- Info.plist: `NSFaceIDUsageDescription` only; `ITSAppUsesNonExemptEncryption = false`; portrait; `UIUserInterfaceStyle = Automatic`; URL scheme `stillbloom`.
- `PrivacyInfo.xcprivacy`: no tracking, no collected data, required-reason APIs declared (from `ios.privacyManifests` in `app.json`).

## 3. Milestones (each is separate; record which succeeded)

1. Local production bundle (`expo export`). No credentials needed.
2. Simulator run (needs Xcode).
3. Signed device build: `npx eas-cli@latest build --profile preview --platform ios` (needs an Apple Developer account; registers the test iPhone).
4. TestFlight: `npx eas-cli@latest build --profile production --platform ios`, then `npx eas-cli@latest submit -p ios` (needs App Store Connect access). **Only with the owner's approval.**
5. App Store review and release. **Only with the owner's approval.**

## 4. Physical-device checklist (cannot be verified in CI)

Use a test iPhone with synthetic data only. Never open or export a real journal while testing.

- [ ] Fresh install: splash → sunrise → welcome; skip the name; first mood check-in works.
- [ ] Upgrade install over the previous TestFlight build: entries, rituals, settings intact.
- [ ] App lock on: cold launch asks; cancel keeps it locked with "Unlock"; background > 1 min relocks; the app switcher shows the plain cover, **including while a sheet (appointment, contact) is open**; open a deep link `stillbloom://letter/<id>` while locked: nothing private shows until unlocked.
- [ ] Turn off the device passcode with app lock on: the app turns the lock off and says why (no lockout).
- [ ] Reminders: create a private appointment ("Oncology test") 16 minutes ahead with a 15-minute reminder; the lock-screen text is generic. Edit the time: only one reminder fires. Delete it: none fires. Turn notifications off in iPhone Settings and return: Settings shows the new state.
- [ ] Backup: save to Files; cancel the share sheet (no file left behind); restore on a second device or after erase.
- [ ] Erase: all data gone, reminders gone, app returns to welcome.
- [ ] Journal: type a long entry, swipe the app away from the app switcher, reopen the entry: the words are offered back. Cancel restores the saved text.
- [ ] Airplane mode: cold launch, write, tick rituals, restart; everything persists.
- [ ] Larger Text at the largest accessibility size, VoiceOver on each tab, Reduce Motion, dark mode, a small iPhone (SE / mini) and a large one.
- [ ] Performance with a synthetic multi-year backup restored: tabs switch instantly, search responds while typing.

## 5. Diagnosing a failed launch or save (without collecting anyone's writing)

Stillbloom has no analytics or crash-reporting SDK and logs nothing. To investigate:

- **Crashes:** Xcode → Window → Organizer → Crashes (TestFlight and App Store builds), or App Store Connect → TestFlight → Crashes. These are Apple's symbolicated stack traces with no app content.
- **TestFlight feedback:** testers can send screenshots and comments from TestFlight. Ask testers to use synthetic entries.
- **Reproduce locally:** the tests run the app's real SQL (`src/test/sqlite.ts`). Add a failing test that reproduces the report, using made-up data.
- **Never** ask a user for their database or backup file. If a backup won't restore, ask only for the message the app showed.

## 6. Privacy statements to keep in sync with the code

| Statement | Where it lives | Backed by |
|---|---|---|
| Nothing collected, no tracking, no network | `docs/privacy-policy.md`, Settings, welcome | no network calls in `src`; no analytics SDKs; privacy manifest |
| Data on the iPhone; included in iCloud Backup when on | policy, Settings, welcome | expo-sqlite stores `Documents/SQLite/ma.db` (+ `-wal`, `-shm`), default iOS file protection, not excluded from backup |
| Reminders never show event names | policy, Settings hint | `src/lib/reminderPlan.ts` (`planEvents`), tested |
| Backup file is readable and includes contacts | policy, backup prompt | `src/lib/backup.ts` |
| Erase removes data, reminders and temporary files | policy, Settings | `src/db/account.ts`, `src/lib/cleanup.ts`, tested |

App Store Connect privacy answers: **Data Not Collected**. Support contact: stillbloomapp@gmail.com.
