# uBIQ IriZ Smart App (Android + iOS)

React Native + Expo (TypeScript) app for the uBIQ IriZ assistant. The UI follows the
"Meet IriZ" page on ubiqautomation.com/iriz-app: black background, purple accents (#7B2CBF, #D9C2FF),
Plus Jakarta Sans, and the Spaces / Scenes / IriZ / Alerts / System tabs.

## Run it

```bash
cd iriz-app
npm install
nvm use                         # uses Node 24.3.0 from .nvmrc
npm run dev                     # start the Expo development server
npx expo install --fix      # aligns package versions with your installed Expo SDK
npx expo start              # press i (iOS simulator), a (Android emulator), or scan the QR with Expo Go
```

Demo sign-in: any 10-digit Indian (+91) or 9-digit UAE (+971) number, then any 6-digit code.
Tap +91 to switch to +971.

## Screens

| Route | Screen |
| --- | --- |
| `app/sign-in.tsx` | Welcome home: mobile + OTP, Apple / Google |
| `app/(tabs)/spaces.tsx` | My Home: 3-column grid of spaces with "n on" badges |
| `app/space/[id].tsx` | One space: lights, dimmers, curtains, AC, locks, valve |
| `app/(tabs)/scenes.tsx` | Scene tiles; tap to run; active scene highlighted |
| `app/(tabs)/iriz.tsx` | IriZ chat: suggestions, "Tap to talk to IriZ", replies that act on the home |
| `app/(tabs)/alerts.tsx` | Today's alerts with one-tap fixes (e.g. lock the main door) |
| `app/(tabs)/system.tsx` | My System: controller, handover (warranties, drawings, last service), support |

## Architecture

```
app/                  screens (Expo Router)
src/theme             design tokens from the website
src/components        Tile, HomeHeader, TabBar, DeviceCard, IrizOrb (mascot), Toast, Screen
src/data              shared domain types + demo home data
src/state             HomeContext: single store; every change goes through run()
src/services
  homeApi.ts          HomeApi interface — MockHomeApi now, CloudHomeApi (REST + MQTT/WebSocket) next
  iriz.ts             IrizClient — LocalIrizEngine (offline commands) now, CloudIrizClient (LLM + tools) next
  safety.ts           safety rails: blocks installer-protected devices, offline devices, out-of-range values
  auth.ts             phone + OTP (mock)
```

Every action, whether from a tap, a scene, an alert fix or IriZ, follows one path:

`IriZ / UI → DeviceAction[] → safety.checkActions → optimistic update → homeApi.sendActions → cloud → edge hub`

The edge hub must run the same safety checks, so a modified app can never bypass them.

## IriZ brain (OpenAI)

IriZ is hybrid:

- **On the phone:** clear home commands ("Goodnight", "Lights off in the study", "Set AC to 24 in the bedroom",
  "Is the main door locked?") run instantly in `LocalIrizEngine`, even with no internet.
- **In the cloud:** everything else goes to the OpenAI-powered IriZ on ubiqautomation.com. The OpenAI key stays on the
  server and is never shipped in the app.
  - `/api/iris/chat` is the website's existing endpoint. It works today for general questions ("hi", "What is KNX?").
  - `/api/iris/app` is the new endpoint that also controls devices through OpenAI tool calling. Copy
    `server/iris-app-route.ts` to `<website>/app/api/iris/app/route.ts` and deploy it. The app detects it automatically.

To point the app at a different server, create `.env` with `EXPO_PUBLIC_IRIZ_API_URL=https://your-server`.

## Next steps

1. **Backend**: implement `CloudHomeApi` against the IriZ API (NestJS) and subscribe to live device state.
2. **IriZ cloud**: implement `CloudIrizClient`. Send the text and home context; the LLM returns `DeviceAction[]` through tool calls.
3. **Voice**: in `app/(tabs)/iriz.tsx` `onMic`, record audio and send it to speech-to-text (Sarvam for Tamil/Hindi, a cloud service for Arabic).
4. **Images**: set `image` on spaces in `src/data/mock.ts`, or let the backend return photo URLs. Copy the room photos from the website's `public/` folder.
5. **Mascot**: replace `IrizOrb` with the official IriZ artwork (PNG or Lottie) and keep the same props.
6. **Push alerts**: add Expo Notifications, with WhatsApp alerts through uWAPP.
7. **Shared package**: move `src/data/types.ts` into the monorepo so the web platform and backend use the same types.
