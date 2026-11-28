# M-DESK Employee (Expo / React Native)

iPhone + Android app for employees. Uses the same backend as M-DESK web (`M-Desk_be`), cookie session `mdesk_session`.

## Run
```
npm install
cp .env.example .env      # EXPO_PUBLIC_API_URL=https://mdesk-backend.onrender.com
npx expo start            # scan QR with Expo Go (iPhone/Android)
npm run typecheck
```
Camera/location work in Expo Go. Production builds: `eas build` (needs Apple/Google accounts).

## Wired
Login (OTP + password), forgot/set password, Home, Notifications, Attendance (clock in/out with selfie + GPS, history/calendar, submit/cancel requests), Leave (balance, apply, history/cancel), Payroll (salary, payslips, detail, PDF share).

## Stubs (`ModuleStub`, endpoints listed on screen)
Tasks, Claims, Tax, Documents, Policies, Training, Feedback, Rooms, Profile, Schedule.

## For the design team
Restyle only `src/ui/theme.ts` and `src/ui/index.tsx` (Txt, Card, Button, Field, Chip...). Screens in `app/` use those, so the look changes everywhere. Logic lives in `src/api`, `src/lib`, `src/auth` — don't touch.

## Known gaps / TODO(api)
- Endpoint payload shapes in `src/api/types.ts` are loose: verify each screen against the real response.
- Leave preview flag, corrections/leave CANCEL body, geofence error code are assumed (marked `TODO(api)`).
- Push notifications need FCM/APNs + a device-token endpoint (GAP-02).
- Cookie session on native: works via `credentials: "include"`; a bearer-token login would be more robust.
- Not offline: clock-in needs a connection.
# M-Desk_emp
