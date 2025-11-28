# 🚀 Moon Lander

A classic lunar lander game built with vanilla JavaScript and HTML5 Canvas. Navigate your spacecraft from the START platform to the FINISH platform while managing fuel and avoiding obstacles.

## 🎮 Gameplay

- **Objective**: Land your spacecraft gently on the FINISH platform
- **Challenge**: Manage your fuel while fighting gravity and avoiding terrain/obstacles
- **Win Condition**: Land with velocity < 50 m/s on the finish platform
- **Progression**: Each level increases in difficulty with more obstacles and tighter platforms

### Controls

| Key | Action |
|-----|--------|
| `↑` / `W` | Main thruster (up) |
| `↓` / `S` | Reverse thruster (down) |
| `←` / `A` | Thrust right (move left) |
| `→` / `D` | Thrust left (move right) |

On mobile devices, touch controls are displayed at the bottom of the screen.

## 🏗️ Project Architecture

```
moonlander/
├── index.html          # Main HTML file with game structure
├── css/
│   └── style.css       # All styling including mobile support
├── js/
│   ├── main.js         # Entry point and initialization
│   ├── game.js         # Core game loop and state management
│   ├── lander.js       # Spacecraft entity and properties
│   ├── level.js        # Level generation and terrain
│   ├── physics.js      # Physics simulation
│   ├── renderer.js     # Canvas rendering
│   └── input.js        # Keyboard and touch input handling
└── README.md           # This file
```

## 📁 File Descriptions

### `index.html`
The main HTML document containing:
- Canvas element for game rendering
- HUD overlay (fuel bar, velocity, altitude, level)
- Start screen with instructions
- Message overlay for game events (crash/land)
- Touch controls for mobile devices
- Rotate device overlay for mobile portrait mode

### `css/style.css`
Complete styling for the game including:
- Dark space theme with green accent colors
- HUD positioning and styling
- Fuel bar with gradient coloring
- Message overlays and buttons
- Mobile responsive design
- Touch control button styling
- Landscape orientation enforcement for mobile

---

## 🎯 JavaScript Modules

### `main.js`
**Entry Point**

The application bootstrap file that:
- Waits for DOM content to load
- Creates the `Game` instance
- Handles start button click to begin gameplay
- Listens for window resize events

```javascript
// Key responsibilities:
- Initialize Game instance with canvas
- Connect start button to game.start()
- Handle window resize → game.resize()
```

---

### `game.js`
**Core Game Controller**

The central orchestrator that manages all game systems.

#### Properties
| Property | Description |
|----------|-------------|
| `canvas` / `ctx` | HTML5 Canvas and 2D rendering context |
| `worldWidth` / `worldHeight` | Virtual game world dimensions (1600×900) |
| `scale` | Ratio for scaling world to canvas size |
| `running` / `paused` | Game state flags |
| `currentLevel` | Current level number |
| `gameState` | State machine: `idle`, `playing`, `crashed`, `landed` |
| `lander` | The player's spacecraft instance |
| `level` | Current level instance |
| `input` | InputHandler instance |
| `renderer` | Renderer instance |
| `physics` | Physics instance |
| `fixedTimeStep` | Physics update rate (1/60 second) |

#### Key Methods
| Method | Description |
|--------|-------------|
| `resize()` | Calculates canvas size maintaining aspect ratio |
| `start()` | Begins the game, initializes first level |
| `initLevel()` | Creates new Level and Lander for current level |
| `gameLoop(time)` | Main loop: input → physics → collision → render |
| `processInput()` | Maps input state to lander thrust |
| `checkCollisions()` | Detects terrain, obstacle, and platform collisions |
| `crash(reason)` | Handles crash state and shows message |
| `land()` | Handles successful landing and level progression |
| `updateHUD()` | Updates fuel, velocity, altitude displays |

#### Game Loop Architecture
```
gameLoop(currentTime)
    ├── Calculate deltaTime
    ├── processInput()          → Map keys to thrust
    ├── physics.update()        → Fixed timestep updates
    ├── checkCollisions()       → Detect crashes/landings
    ├── updateHUD()             → Update UI elements
    └── renderer.render()       → Draw frame
```

---

### `lander.js`
**Spacecraft Entity**

Represents the player's lunar lander with all its properties and state.

#### Properties
| Property | Description |
|----------|-------------|
| `x`, `y` | Position (center of lander) |
| `width`, `height` | Dimensions (40×50 pixels) |
| `vx`, `vy` | Velocity components |
| `thrustUp/Down/Left/Right` | Active thrust flags |
| `mainThrustPower` | Upward thrust strength (150) |
| `sideThrustPower` | Lateral thrust strength (80) |
| `reverseThrustPower` | Downward thrust strength (60) |
| `fuel` | Fuel percentage (0-100) |
| `fuelConsumption` | Fuel use rate per second |
| `crashed` / `landed` | State flags |
| `thrustFlicker` | Random value for flame animation |

#### Key Methods
| Method | Description |
|--------|-------------|
| `getBounds()` | Returns rectangle for collision detection |
| `consumeFuel(dt)` | Decreases fuel based on active thrusters |
| `getThrust()` | Returns {x, y} thrust vector based on active thrusters |
| `isThrusting()` | Returns true if any thruster is active |

---

### `level.js`
**Level Generation**

Procedurally generates game levels with increasing difficulty.

#### Properties
| Property | Description |
|----------|-------------|
| `width`, `height` | Level dimensions |
| `levelNumber` | Current level (affects difficulty) |
| `startPlatform` | Start platform object {x, y, width, height} |
| `finishPlatform` | Finish platform object |
| `terrain` | Array of line segments [{x1, y1, x2, y2}] |
| `obstacles` | Array of rectangular obstacles |
| `stars` | Background star positions for rendering |

#### Key Methods
| Method | Description |
|--------|-------------|
| `generate()` | Master generation method |
| `generateStars()` | Creates 150 random background stars |
| `generatePlatforms(difficulty)` | Places start/finish platforms (smaller at higher difficulty) |
| `generateTerrain(difficulty)` | Creates bottom terrain with midpoint displacement |
| `generateCeilingHazards(difficulty)` | Adds stalactites at difficulty ≥ 3 |
| `generateObstacles(difficulty)` | Places floating obstacles at difficulty ≥ 2 |
| `isNearPlatform(x, y)` | Checks if position conflicts with platforms |

#### Difficulty Scaling
- **Platforms**: Shrink from 120px to 80px width
- **Terrain**: More variation and segments
- **Ceiling hazards**: Appear at level 3+
- **Obstacles**: Appear at level 2+, increase in count

---

### `physics.js`
**Physics Simulation**

Handles gravity, thrust, drag, and velocity updates.

#### Properties
| Property | Description |
|----------|-------------|
| `gravity` | Downward acceleration (40 px/s²) |
| `drag` | Air resistance coefficient (0.01) |

#### Key Methods
| Method | Description |
|--------|-------------|
| `update(lander, dt)` | Applies physics for one timestep |

#### Physics Update Steps
1. Get thrust vector from lander
2. Apply gravity (constant downward force)
3. Apply thrust (from active thrusters)
4. Apply drag (velocity-squared resistance)
5. Update velocity: `v = v₀ + a × dt`
6. Clamp velocity to maximum (500 px/s)
7. Update position: `x = x₀ + v × dt`
8. Update visual effects (thrust flicker)

---

### `renderer.js`
**Canvas Rendering**

Handles all visual output to the HTML5 Canvas.

#### Properties
| Property | Description |
|----------|-------------|
| `ctx` | Canvas 2D rendering context |
| `game` | Reference to Game instance for dimensions |

#### Key Methods
| Method | Description |
|--------|-------------|
| `render(lander, level)` | Main render method called each frame |
| `drawStars(level)` | Renders background star field |
| `drawTerrain(level)` | Renders filled terrain with outline |
| `drawPlatform(platform, color, label)` | Renders platform with glow and label |
| `drawObstacles(level)` | Renders hazard obstacles with stripes |
| `drawLander(lander)` | Renders spacecraft with rotation and effects |
| `drawThrust(lander)` | Renders engine flames with gradients |
| `drawExplosion(x, y)` | Renders crash explosion animation |

#### Visual Effects
- **Velocity-based tilt**: Lander leans in direction of travel
- **Thrust vibration**: Random position offset when thrusting
- **Rotation vibration**: Random rotation when thrusting
- **Scale pulsing**: Subtle size change when thrusting
- **Flame animation**: Random flame shapes with gradient coloring

---

### `input.js`
**Input Handling**

Manages keyboard and touch input for both desktop and mobile.

#### Properties
| Property | Description |
|----------|-------------|
| `keys` | Object tracking {up, down, left, right} state |
| `isMobile` | Boolean flag for mobile device detection |

#### Key Methods
| Method | Description |
|--------|-------------|
| `constructor()` | Sets up keyboard listeners and mobile detection |
| `detectMobile()` | Checks for touch capability and screen size |
| `setupTouchControls()` | Initializes touch event handlers for mobile |
| `handleKeyDown(e)` | Sets key state to true |
| `handleKeyUp(e)` | Sets key state to false |

#### Supported Keys
- Arrow keys: `↑` `↓` `←` `→`
- WASD keys: `W` `A` `S` `D`

#### Mobile Support
- Detects touch-capable devices
- Adds `is-mobile` class to body
- Binds touch events to on-screen buttons
- Handles touch start/end/cancel/move events

---

## 🎨 Visual Design

### Color Palette
| Element | Color |
|---------|-------|
| Background | `#0a0a1a` (dark blue-black) |
| UI Accent | `#00ff00` (bright green) |
| Finish Platform | `#ff6600` (orange) |
| Obstacles | `#ff4444` (red) |
| Lander Body | `#c0c0c0` (silver) |
| Thrust Flames | Yellow → Orange → Red gradient |

### HUD Elements
- **Fuel Bar**: Gradient bar showing remaining fuel
- **Velocity**: Speed in m/s with color coding (green < 2, yellow < 4, red ≥ 4)
- **Altitude**: Distance from bottom in meters
- **Level**: Current level number

---

## 📱 Mobile Support

The game includes full mobile support:
- **Touch Controls**: On-screen buttons for thrust
- **Landscape Requirement**: Overlay prompts user to rotate device
- **Responsive Scaling**: UI elements resize for smaller screens
- **Touch Event Handling**: Proper touch start/end/cancel handling

---

## 🚀 Running the Game

1. Serve the files with any HTTP server:
   ```bash
   python3 -m http.server 8080
   ```

2. Open in browser:
   ```
   http://localhost:8080
   ```

3. Click "START GAME" and navigate to the finish platform!

---

## 🔧 Technical Notes

- **Fixed Timestep**: Physics runs at 60 updates/second for consistency
- **Aspect Ratio**: Game maintains 16:9 ratio (1600×900 virtual world)
- **Collision Detection**: Line-rectangle and rectangle-rectangle intersection tests
- **Procedural Generation**: Levels generated algorithmically with difficulty scaling
- **ES6 Modules**: Uses native JavaScript modules (requires HTTP server)

---

## 📄 License

This project is open source and available for learning and modification.
