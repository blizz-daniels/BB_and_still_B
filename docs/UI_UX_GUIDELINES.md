# UI and UX guidelines

## Kalagun · Chapter One

Keep the opening recap skippable by starting the day. Retain cash and active friend, route guidance, time and circuit state in play. E acts, T speaks, F handles vehicles and Q switches. Provide clickable actions, simple subtitles, pause controls, slot recovery and visible save errors. Continue requires a readable current or previous checkpoint. The player menu must avoid studio and character-rendering dependencies.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

Keep status and actions legible. Use the Kala State green, strong typography, and the game's cultural identity. Build screens alongside the systems they operate. [Master specification §§87–92](../MASTER_DEV_PROMPT.txt)

The Phase 01 menu uses semantic navigation, visibly unavailable destinations, and native modal panels. Verify keyboard navigation, Escape dismissal, visible focus, and focus return. Menu text size and reduced motion are persisted accessibility options. System reduced-motion preference also applies.

Add controller support, input remapping, gameplay camera settings, and HUD controls as there are underlying systems to exercise.

The Development Sandbox keeps the scene, camera controls, and performance readings visible together. Keyboard input applies only while the scene has focus. Tab leaves the viewport normally. The graphics preset persists between visits, and camera controls take effect in the current yard session. The saved reduced-motion preference and system preference apply to the sandbox camera.

The Asset Library keeps search and selection beside the model viewport and editing controls. Edits are staged as drafts, while saved versions remain available from Version history. Validation messages name the failing fields, and a historical version opens for inspection before an explicit restore.

The Charles & Reggie trial supports Q while the viewport has focus and offers equivalent buttons in the character panel. The selected button and position marker show who is active. Wardrobe changes take effect immediately and the panel reports whether they were saved. The close-up and follow views use the existing camera accessibility preference.

Explore Kalagos places district identity and the main menu link on the left, and navigation on the right. The north-up map indicates the active actor's position and facing and the partner's position. Players choose the same destinations with the map pins or with the keyboard-accessible destination select. The region reports walking distance and arrival, and the character button is equivalent to Q. [District screen](../src/gameplay/kalagos/district-screen.tsx)

When a door or room fixture is in range, the building card identifies the property and offers an action through E or a button. Indoors it also shows the light and water status. Registration and changes report their save result. The indoor camera stays within the room and hides the active model in close quarters so the fixture stays visible. [District screen](../src/gameplay/kalagos/district-screen.tsx)

The district clock stays near the location label. The Talk button and T open a keyboard-accessible conversation with the nearest resident in range. Escape and End conversation close it and return focus to the viewport. An optional simpler line is available when the authored original uses Pidgin. Short excerpts from nearby resident exchanges appear above the controls. [Conversation panel](../src/gameplay/kalagos/conversation-panel.tsx)

The vehicle card uses F for entry, exit, boarding and the passenger stop request. R appears beside a repair, refuel or tow action when available. The driving card shows speed, fuel and condition, and the controls change to W/S, A/D and Space. The map shows parked vehicles, the danfo stops and the service bay. Walking guidance pauses while riding. [Vehicle panel](../src/gameplay/kalagos/vehicle-panel.tsx)

