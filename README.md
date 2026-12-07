# D&D IRL DM Helper

Run live battle maps for tabletop games on a laptop, tablet, or phone.

This app helps a Dungeon Master (DM) run in-person Dungeons & Dragons sessions without paper maps. You can upload any battle map, hide parts of it with animated fog of war, overlay a crisp grid, and place or move creature tokens. The app runs on Web, Android, and iOS from one Expo and React Native codebase.

## Why use this app?

- **Fast table setup**: Upload a map image once and save your session locally. Your fog, grid, and tokens stay ready for the next game night.
- **Smooth pan and zoom**: Move around large maps at 60 FPS with mouse wheel, trackpad, or touch pinch gestures.
- **Animated fog of war**: Reveal or hide areas with a square brush or a drag rectangle. Switch between **DM View** (see through the fog) and **Player View** (solid fog) with one tap.
- **Sharp vector grid**: Resize grid cells at any time. The grid stays crisp at every zoom level because it renders in screen space with Skia.
- **Rich tokens**: Place `1x1` to `4x4` tokens with custom colors, still images, or animated GIF and WebP art. Hover or tap a token to show a large preview card.

## Quick start

### Requirements

- Node.js 18 or newer
- npm
- Optional: Android Studio or Xcode if you want to run native mobile builds

### Install and run

1. Clone the repository and enter the folder:

   ```bash
   git clone https://github.com/SCube19/dnd-irl-dm-helper.git
   cd dnd-irl-dm-helper
   ```

2. Install packages:

   ```bash
   npm install
   ```

   > [!NOTE]
   > The repo includes `.npmrc` with `legacy-peer-deps=true`. You need this setting because React 19 and some React Native packages declare older peer ranges.

3. Start the app for your target platform:

   ```bash
   npm run web      # Run in a desktop or tablet browser
   npm run android  # Run on an Android device or emulator
   npm run ios      # Run on an iOS simulator (macOS only)
   npm start        # Open the Expo dev menu
   ```

## How to use the map screen

Open the home screen to pick the bundled sample map or upload your own image. Once a map opens, use the top toolbar to switch tools:

| Mode | Action |
|---|---|
| **Pan** | Drag to move the map, scroll or pinch to zoom, and tap or hover a token to inspect its art. |
| **Erase** | Brush over cells to reveal fog of war. Adjust the brush size with the slider. |
| **Rect** | Drag a rectangle to reveal a large area at once. |
| **Cover** | Brush over cells to put fog back on the map. |
| **Cover Rect** | Drag a rectangle to hide a large area with fog. |
| **+ Token** | Pick a color, size (`1x1` to `4x4`), and optional image or GIF. Tap a cell to place or restyle a token. |
| **Move Token** | Hold and drag a token to another cell. Tap a token to toggle its preview card. |
| **Remove Token** | Tap a token to delete it. |
| **Grid** | Pan and zoom while adjusting the grid cell size slider. |

> [!TIP]
> On the web, you can paste an image, GIF, Giphy link, or Imgur `.gifv` link straight from your clipboard while the **+ Token** panel is open.

Click **Save State** in the top-left corner to save the map name, grid size, fog mask, and tokens. On the web, data saves to IndexedDB. On Android and iOS, data saves to the app file system.

## Architecture and project layout

The map screen uses a modular **layer architecture**. Each map feature (grid, fog, tokens, and HUD controls) is an isolated layer. Layers never import each other's components. Instead, they share state and events through a central orchestrator.

```text
src/
├── views/                  # Top-level screens (HomeScreen, MapScreen)
├── layers/
│   ├── orchestrator/       # LayerOrchestrator, keyed state store, LayerStorage persistence
│   ├── interaction/        # Three-stage input pipeline: gestures/ -> modes.ts -> events.ts
│   ├── viewport/           # MapSpace camera context (Reanimated SharedValues) and z-order table
│   └── layerdef/           # Concrete layers: grid/, token/, FogLayer, UILayer
├── hooks/                  # Shared hooks (useMapTransform, useFogOfWar, useLatest)
├── shaders/                # Skia RuntimeEffect fog shader (SkSL)
├── components/             # UI widgets (toolbar, token brush panel, sliders, cards, modals)
└── utils/                  # Color math and cross-platform storage (IndexedDB / FileSystem)
```

### How the pieces fit together

1. **Shared state (`src/layers/orchestrator/store.ts`)**: Each layer defines a typed `LayerKey` at module scope (for example, `GridLayerKey`, `FogLayerKey`, and `TokenLayerKey`). Layers and the HUD read and update slots with `useLayerStore`.
2. **Interaction pipeline (`src/layers/interaction/`)**:
   - **Raw gestures (`gestures/`)**: One small hook per gesture (`pan/zoom`, `stroke`, `rect select`, `drag`, `tap`, `hover`). Each hook converts screen input into map coordinates.
   - **Mode bindings (`modes.ts`)**: A single table (`MODE_BINDINGS`) maps each `InteractionMode` to the gestures it allows and the events it sends.
   - **Typed event bus (`events.ts`)**: Layers subscribe to domain events such as `fogRevealPoint` or `tokenPlace` with `useLayerInteraction`. Any layer can also emit its own events with `useLayerDispatch`.
3. **Viewport and z-order (`src/layers/viewport/`)**: `MapSpaceProvider` shares the map size and Reanimated camera `SharedValue`s so pan and zoom run without React re-renders. `zOrder.ts` holds every layer's stacking order (`LAYER_Z` and `HUD_Z`) in one place.
4. **Pluggable persistence (`src/layers/orchestrator/persistence.ts`)**: Each layer registers a `serialize` and `deserialize` handler with `useLayerPersistence`. Persistence talks to a `LayerStorage` interface (`load`, `save`, `flush`). By default, all layers save into one JSON map record. However, any layer can pass its own async storage backend.

## Future roadmap

The layer architecture prepares the app for bigger features without rewriting existing layers:

- **Dual-screen DM and player sync**: Run the DM view on a laptop and show the Player view on a TV or second tablet over a local network or cloud sync.
- **Custom per-layer storage backends**: Move heavy binary data (such as large fog masks or image blobs) out of JSON and into dedicated IndexedDB blobs, SQLite, or remote APIs through `LayerStorage`.
- **More battle-map layers**: Add new layers on top of `LayerOrchestrator` and `MODE_BINDINGS`, such as:
  - Freehand map notes and drawings
  - Area-of-effect spell templates (cones, spheres, lines, and cubes)
  - Distance ruler and movement path measurement
  - Dynamic walls, line of sight, and light sources
- **Richer tokens and combat tools**: Add token names, HP bars, status badges, and an initiative tracker overlay.
- **Undo and redo history**: Record fog and token actions so the DM can undo mistakes during a game.
- **Automated testing and CI**: Add a full test suite and GitHub Actions checks for TypeScript and web builds.

## Contributing and development notes

- **Default branch**: Open pull requests against `trunk-dev`.
- **Type check before committing**: Run `npx tsc --noEmit --noUnusedLocals` and verify zero errors.
- **Signed commits**: This repository requires verified commit signatures on `trunk-dev`.

> [!IMPORTANT]
> Keep browser-only APIs (`window`, `document`, `ClipboardEvent`, `WheelEvent`, `PointerEvent`) behind a `Platform.OS === "web"` check. Always remove listeners in `useEffect` cleanup.

### Platform notes

- **Skia and Reanimated**: This project uses `@shopify/react-native-skia` v2 with Expo 53 and React Native Reanimated. Keep pan, zoom, and token drag math in Reanimated `SharedValue`s so mobile and web stay smooth.
- **Animated tokens**: Use `TokenImage` for token art. On the web, it renders a plain `<img>` tag so GIF and WebP tokens keep playing inside zoomed views. Avoid cropping or canvas re-encoding on animated images.

## License

This project uses the `0BSD` license. See [LICENSE](./LICENSE) for details.
