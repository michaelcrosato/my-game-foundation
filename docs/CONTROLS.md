# Controls

The rules every game here plays by: how a controller, a keyboard and mouse, and a phone should work. The first part is the owner's, word for word. The rest says what the base already does about each line, what a game still has to do, and where the owner's own projects disagree.

## The standard

From the owner's game matrix, the UI and UX section now in use (`ui-10ft-v5`, read 24 December 2026). It is the same text, word for word, that `docs/CONTROLS.md` in my-3d2dge quotes as his.

> **10-Foot Controller-First Philosophy.** Design the game around a PS5 DualSense (or any pad the browser reports in its standard mapping) played on a TV at 10 feet. With keyboard and mouse, it's the same game on the same screens, not a separate desktop layout, but they should feel native, not like stand-ins for controller buttons. The keyboard uses the keys PC players expect for the genre. The mouse aims, looks, and clicks menu items and things in the world (hover moves the focus) wherever the genre uses it. On-screen prompts follow the input used last: PlayStation glyphs for the controller (with a Settings option to show Xbox glyphs, A B X Y, instead), and keys and mouse buttons for keyboard and mouse.
>
> PS5 DualSense enhanced features where they make sense for the game: light bar, gyro, touchpad, analog triggers, adaptive triggers, haptics, speaker, and mic. PS5-only features are extras. The game must be fully playable on any controller. Features that need permission (like the mic) can only be turned on in the game's settings if the player has already allowed them in their 52in1 settings.
>
> Do not use overly dense, web-style data screens.
>
> Tertiary: Touch-only devices. Design the game for touch on a phone, played in both portrait (9:16) and landscape (16:9). Redesign the mobile UI from the ground up if needed for the best experience. Touch is an add-on and must not influence the way the game is played on gamepad or mouse/keyboard.
>
> - Allow players to swipe away temporary dialogue, notifications, and menus.
> - Use multitouch support.
> - Use contact/context-sensitive pop-up actions where needed.
> - Use assists to make up for the limits of touch controls: automate common, low-skill actions that are simple to code. For example: Hack-and-slash: auto basic attack, so the player's other hand is free for abilities, Dual-stick shooter: auto-fire at nearby enemies when the aim stick isn't in use, Racing: auto acceleration and gear changes, aim assist when a player is aiming as is relatively close to the intended target. If the automation is complicated to implement it is probably something that shouldn't be automated.

An older version of the section (`ui-10ft-v6`, used for his VR batch) adds a thought worth keeping: treat controller or keyboard, touch, and VR like classes in a role-playing game. The world, the rules and the goal are the same; what the hands do may differ, and nobody has to balance one against another.

## What the base does, and what the game does

| The standard says | The base does it | The game does |
|---|---|---|
| Controller first, any standard pad | One list of actions feeds every device. Sticks have an even dead zone, triggers give 0 to 1, ✕ ○ d-pad and stick work every menu | Gives each action a pad button first, then keys, then touch |
| Keys and mouse feel native | Mouse look with the pointer held, mouse aim at a place in the world, hover moves the focus, a click picks, the wheel is a button | Picks the keys its kind of player expects (table below) |
| Prompts follow the last input | `seat.prompt('jump')` gives ✕, A, Space or the touch word. A nudged mouse or a drifting stick doesn't count as input. Letters come from the player's own keyboard layout where the browser tells | Never writes a key or button into a line |
| PlayStation glyphs, Xbox as a setting | Default `ps`, setting `symbols`. `strokeSymbol()` draws ✕ ○ □ △ where the typeface has none | Draws them in its own style |
| DualSense extras | Trigger travel, vibration, the touchpad's click (`Pad17`). **Not here yet:** light bar, gyro, adaptive triggers, speaker, mic, touchpad fingers. my-3d2dge has a module for them (`engine/modules/dualsense.js`, MIT) | Never needs one to be playable |
| Readable at ten feet, no dense screens | `pane.size()` gives word sizes for a TV, a laptop and a phone. The check fails cut-off words and flags small ones | Short lists, one thing a row |
| Touch upright and sideways | A floating stick, buttons in arcs round the thumb, a pause corner, notches respected; nothing smaller than 48 px, nothing overlapping, a held button never moves | Draws them, and lays its HUD out for both ways of holding |
| Swipe away | A swipe is `ui.swiped` in menus and can set off an action in play | Closes its own boxes on it |
| Multitouch | Every finger holds its own thing | |
| Buttons that pop up when they have something to do | `seat.offer('use', 'Talk')`, and `seat.offer('use', null)` | Says when |
| Assists on touch only | `seats[0].assist` is true only for a touch player with Touch help on | `if (input.assist) ...` in the rules, for simple, common things |

## Rules the base holds to, because earlier games broke them

In a tally of the matrix's own checks, half of the build send-backs and two thirds of the QA ones were one player's input reaching another, or keys stuck across a focus or device change. So these live in the base, each with a test in `test/controls.test.mjs`:

1. A tap shorter than a frame is one press. Never none, never two.
2. Losing focus, hiding the tab or losing the mouse lets go of everything and pauses. Coming back moves nothing.
3. A pad button still held after a pause does nothing until it comes up.
4. Taking up another device lets go of the first.
5. The press that closes a menu does nothing in the game.
6. A player's seat owns its devices. Nobody's press, prompt or vibration reaches another seat, and an unclaimed device plays for nobody.
7. The one who paused works the pause menu.
8. A lost controller pauses and says so.
9. Button 16 (PS) is never delivered, and Options does nothing while Create is held: both belong to the site around the game. That is 52in1's rule for its hub.
10. A phone can always pause: there is a corner for it.
11. A pad can't switch sound on in a browser. `app.wantsKey` is true while a player on a pad has no sound, and the title says so then. Everyone else starts it by choosing Start.

## Buttons

Where his projects agree, this is the layout; where they don't, it follows the my-3d2dge standard, which is the one written down in his words.

| | Controller | Keyboard and mouse |
|---|---|---|
| Move | Left stick | WASD, and arrows where they're free |
| Look, aim | Right stick | Mouse |
| Main verb, confirm | ✕ | Space; Enter in menus |
| Back, dodge, crouch | ○ | Esc in menus; Shift to dodge; **C** to crouch |
| Attack, reload | □ | Left click; R to reload |
| Use, talk, swap | △ | E; Q or the wheel to swap |
| Fire, throttle / aim, brake | R2 / L2 | Left click, W / right click, S |
| Shoulder actions | R1 / L1 | Q, F, G |
| Sprint / camera | L3 / R3 | Shift / V or C |
| Quick slots | D-pad | 1 to 4 |
| Map | Touchpad, and one more button | Tab is the browser's: use M |
| Pause | Options | Esc or P |

Never Ctrl or ⌘ beside WASD: Ctrl+W closes the tab before the page hears it. The base refuses it. It also refuses one button with two jobs, Esc or Options as anything but pause, a touchpad-only action, and an action that a device can't reach.

By kind of game:

| Kind | Pad | Keys and mouse | Touch does by itself |
|---|---|---|---|
| Side view | ✕ jump, □ act, ○ dash | Space jump, J or click act, Shift dash | Nothing: two big buttons are enough |
| From above, two sticks | Left moves, right aims, R2 fires | WASD, mouse aims, click fires | Fires at what's near when the right thumb is away |
| On foot in 3D | Right stick looks, R2 L2, ✕ ○ □ △ | Mouse looks, clicks, E, Shift, C | Fires under the sights, pulls aim close, sprints at the stick's rim |
| Vehicle | R2 gas, L2 brake, left stick steers, ✕ or R1 slides | WASD, Space slides | Gas and gears |
| Board, cards, page | D-pad or stick moves the focus, ✕ picks, ○ undoes, L1 R1 turn pages | Mouse points and clicks; arrows work too | Tap; long lists scroll |
| World seen from high above | Left stick moves a pointer, right stick the view, R2 L2 zoom | Mouse points, wheel zooms | Tap and drag; two fingers zoom |
| Rhythm | Face buttons and the d-pad | D F J K or arrows | Tap zones, never small buttons |
| One screen, many players | A pad each; ✕ joins | Two can share: WASD side and arrows side (`keys2`) | One phone, one player |

## Where his projects disagree

| Point | This base, as in my-3d2dge | Elsewhere |
|---|---|---|
| Glyphs on an unknown pad | PlayStation, with a setting | Geco guesses from the pad's name and shows Xbox letters when it can't tell; I found no setting |
| Ctrl to crouch | Never | gecam, my-3dge and agent-engine still bind it |
| Use | △ | □ in Geco, gecam and agent-engine |
| Crouch | ○ | R3 in Geco |
| Grenade | L1 | R1 in Geco and gecam |
| Touchpad as the map | Yes, with a second button | Geco has no touchpad button |

## Not checked

Everything above was tested with made-up key, pad and finger events in Node. No real controller, phone or TV has been used, and no person has judged the feel. Vibration, the pointer lock and sound starting need a real browser.
