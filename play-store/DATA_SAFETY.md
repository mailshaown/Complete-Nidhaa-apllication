# Google Play Data Safety Declaration — Nidhaa (`app.nidhaa.prayer`)

Use these exact responses when completing the **App content → Data safety** form in Google Play Console:

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **No** |
| Is all of the user data collected by your app encrypted in transit? | **N/A** (no user data collected; all optional network lookups enforce HTTPS via `network_security_config.xml`) |
| Does your app contain ads? | **No** |
| Are users required to create an account? | **No** |

## Permissions Justification (Play Console App Content)

- `ACCESS_FINE_LOCATION` & `ACCESS_COARSE_LOCATION` — Optional foreground-only location access used solely when the user taps GPS detection to calculate exact local Salah times and Qibla bearing. No background location (`ACCESS_BACKGROUND_LOCATION`) is requested.
- `POST_NOTIFICATIONS` — Used strictly to deliver local Salah time and pre-prayer Adhan reminders configured by the user.
- `VIBRATE` — Used for gentle haptic alignment feedback on the Qibla compass.
- `INTERNET` & `ACCESS_NETWORK_STATE` — Used only for optional city-name resolution and web font loading; core prayer times, Adhan audio, Qibla, and Hijri calendar run offline.
