# Gamepad support across browsers

What the browsers do with controllers, what the game does about it, and what has been tested on
real hardware. Compiled November 2026. "Unverified" means the sources don't settle it, so the code
has to cope with either answer.

## Support

Supported: current Chrome, Edge, Firefox and Safari on desktop. Best effort: iPad and Android, as
the layout isn't built for them.

|                                            | Chrome / Edge                  | Firefox                                                      | Safari (macOS)                                          | Safari (iOS / iPadOS)                   |
| ------------------------------------------ | ------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------- |
| Basic input                                | Chrome 21+, Edge 12+           | 29+                                                          | 10.1+                                                   | 10.3+                                   |
| Rumble (`vibrationActuator`, `playEffect`) | Chrome 68+                     | No in MDN's data (an older experimental `pulse()` is listed) | 16.4+ in MDN's data; WebKit's blog announces it in 17.0 | No in MDN's data; unverified on devices |
| Trigger rumble                             | 126+, experimental             | No                                                           | No                                                      | No                                      |
| Controllers visible at once                | 4, fixed slots                 | No documented limit; one user report saw 4                   | Unverified                                              | Unverified                              |
| `getGamepads()` shape                      | 4 items, `null` in empty slots | Reported to list connected pads only                         | Unverified                                              | Unverified                              |

One guide says recent Firefox builds have `vibrationActuator`, while MDN's data says no. The game
follows MDN and detects it at runtime regardless, so either answer works.

## Browser behaviour and how the game handles it

| Behaviour                                                                                                                                                                                                                                      | What the game does                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing is visible until a button is pressed on the pad, and `gamepadconnected` only fires after that. It's a privacy rule in the spec.                                                                                                        | Never expects pads up front. The lobby says "Press any button".                                                                                                                         |
| In Firefox, using one pad reportedly reveals the others.                                                                                                                                                                                       | Seats are claimed by pressing A on that controller, so this makes no difference.                                                                                                        |
| `getGamepads()` returns snapshots in some browsers; a kept object goes stale.                                                                                                                                                                  | Re-reads it every frame and never keeps a `Gamepad`.                                                                                                                                    |
| Arrays may be fixed with nulls or compact.                                                                                                                                                                                                     | Uses each pad's own `index`, skips `null` and never assumes position.                                                                                                                   |
| A freed index gets reused.                                                                                                                                                                                                                     | A disconnect ends that seat's assignment; a new connection has to press A.                                                                                                              |
| `id` has no specified format and identical controllers share it. Chromium: `Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)`. Firefox: `810-3-USB Gamepad`. Windows XInput: `Xbox 360 Controller (XInput STANDARD GAMEPAD)`. | Uses `id` only to choose button prompts and to remember a button setup, with generic prompts as the fallback. It never identifies one controller.                                       |
| `mapping` is `"standard"` or empty, and one browser may recognise a pad another doesn't.                                                                                                                                                       | Standard pads use the table below. Others get a best guess and a "Set up this controller" step, saved per `id` on the device.                                                           |
| Chrome and Edge stop at 4 slots.                                                                                                                                                                                                               | Up to 4 controller seats in every browser. Other seats are shared or use the mouse.                                                                                                     |
| Rumble can be missing, even when the controller has motors.                                                                                                                                                                                    | Checks `canPlayEffectType`, and ignores rejected promises. The setting is hidden when no connected pad supports it. Every rumble cue also has a visual one. Only `dual-rumble` is used. |
| Hidden pages stop rumble, and `playEffect` rejects with `InvalidStateError`.                                                                                                                                                                   | Doesn't rumble while hidden.                                                                                                                                                            |
| Firefox reportedly blocks input in background tabs and unfocused windows, and animation frames pause when hidden. Safari: unverified.                                                                                                          | Polls on animation frames and stops when hidden. On return, buttons still held count only after being released, so nothing fires by accident.                                           |
| Chromium hides a button or stick until it has been seen released or at rest.                                                                                                                                                                   | A worn stick can read as dead, so the D-pad always works, and the settings diagram lights up each button pressed. It does not show raw stick values.                                                                                          |
| Input timing varies, especially over Bluetooth.                                                                                                                                                                                                | Acts on press edges, and bases repeats on elapsed time rather than frames. Sticks have a dead zone.                                                                                     |
| Triggers can be analog or digital.                                                                                                                                                                                                             | Reads `value` with `pressed` as a fallback, against a threshold.                                                                                                                        |
| The `gamepad` Permissions Policy can block the API, and `getGamepads()` then throws `SecurityError` (e.g. in an iframe).                                                                                                                       | Wraps access. If unavailable, all controller UI stays hidden and the game plays normally.                                                                                               |
| Secure context requirement: unverified.                                                                                                                                                                                                        | Host over HTTPS; `localhost` works for development. A refusal is treated like the case above.                                                                                           |

## Standard mapping

| Index | Control         | Index     | Control                                               |
| ----- | --------------- | --------- | ----------------------------------------------------- |
| 0     | Bottom (A)      | 9         | Start                                                 |
| 1     | Right (B)       | 10, 11    | Left and right stick press                            |
| 2     | Left (X)        | 12, 13    | D-pad up, down                                        |
| 3     | Top (Y)         | 14, 15    | D-pad left, right                                     |
| 4, 5  | LB, RB          | 16        | Centre (not used: browsers and systems often take it) |
| 6, 7  | LT, RT (analog) | Axes 0, 1 | Left stick x, y, from -1 to 1                         |
| 8     | Select          | Axes 2, 3 | Right stick x, y, from -1 to 1                        |

## Tested on real hardware

Automated runs use a faked `navigator.getGamepads()` in headless Chrome, which can't confirm any
of this. Add a row per browser and controller tried.

| Date | Browser and version | OS  | Controller and connection | Mapping | Rumble | Notes |
| ---- | ------------------- | --- | ------------------------- | ------- | ------ | ----- |
|      |                     |     |                           |         |        |       |

Still to check: Safari's slot limit and array shape, Safari's behaviour in hidden tabs, Firefox's
limit and rumble, and rumble on iOS.

## Sources

- [MDN: Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API)
- MDN compatibility data: [Gamepad](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Gamepad.json), [GamepadHapticActuator](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/GamepadHapticActuator.json)
- [caniuse: Gamepad](https://caniuse.com/gamepad)
- [W3C Gamepad specification](https://www.w3.org/TR/gamepad/)
- [WebKit: features in Safari 17.0](https://webkit.org/blog/14445/webkit-features-in-safari-17-0/)
- [Chromium issue on the limit of 4](https://issues.chromium.org/issues/40275102)
- [w3c/gamepad issue on `id`](https://github.com/w3c/gamepad/issues/199)
- [web.dev: gamepad article](https://web.dev/articles/gamepad)
- [freeCodeCamp: Gamepad API guide](https://www.freecodecamp.org/news/gamepad-api-javascript-guide/)
- [Smashing Magazine: Gamepad API in web games](https://www.smashingmagazine.com/2015/11/gamepad-api-in-web-games/)
- [Construct forum report on pad limits](https://www.construct.net/en/forum/construct-3/general-discussion-7/max-number-gamepads-connected-166309)
