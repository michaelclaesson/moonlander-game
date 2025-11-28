import { Lander } from './lander.js';
import { Level } from './level.js';
import { InputHandler } from './input.js';
import { Renderer } from './renderer.js';
import { Physics } from './physics.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Game dimensions (virtual game world size)
        this.worldWidth = 1600;
        this.worldHeight = 900;
        
        // Set initial canvas size
        this.resize();
        
        // Game state
        this.running = false;
        this.paused = false;
        this.currentLevel = 1;
        this.gameState = 'idle'; // idle, playing, crashed, landed, won
        
        // Game objects
        this.lander = null;
        this.level = null;
        
        // Systems
        this.input = new InputHandler();
        this.renderer = new Renderer(this.ctx, this);
        this.physics = new Physics();
        
        // Timing
        this.lastTime = 0;
        this.accumulator = 0;
        this.fixedTimeStep = 1 / 60; // 60 physics updates per second
        
        // UI Elements
        this.fuelFill = document.getElementById('fuel-fill');
        this.velocityDisplay = document.getElementById('velocity-display');
        this.altitudeDisplay = document.getElementById('altitude-display');
        this.levelDisplay = document.getElementById('level-display');
        this.messageOverlay = document.getElementById('message-overlay');
        this.messageTitle = document.getElementById('message-title');
        this.messageText = document.getElementById('message-text');
        this.messageButton = document.getElementById('message-button');
        
        // Message button handler
        this.messageButton.addEventListener('click', () => this.handleMessageButton());
    }
    
    resize() {
        // Calculate the maximum size that fits in the viewport while maintaining aspect ratio
        const aspectRatio = this.worldWidth / this.worldHeight;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const viewportAspect = viewportWidth / viewportHeight;
        
        let canvasWidth, canvasHeight;
        
        if (viewportAspect > aspectRatio) {
            // Viewport is wider than game aspect ratio
            canvasHeight = viewportHeight * 0.95;
            canvasWidth = canvasHeight * aspectRatio;
        } else {
            // Viewport is taller than game aspect ratio
            canvasWidth = viewportWidth * 0.95;
            canvasHeight = canvasWidth / aspectRatio;
        }
        
        this.canvas.width = canvasWidth;
        this.canvas.height = canvasHeight;
        
        // Calculate scale for rendering
        this.scale = canvasWidth / this.worldWidth;
    }
    
    start() {
        this.running = true;
        this.currentLevel = 1;
        this.initLevel();
        this.gameLoop(0);
    }
    
    initLevel() {
        this.level = new Level(this.worldWidth, this.worldHeight, this.currentLevel);
        this.lander = new Lander(
            this.level.startPlatform.x + this.level.startPlatform.width / 2,
            this.level.startPlatform.y - 50
        );
        this.gameState = 'playing';
        this.levelDisplay.textContent = this.currentLevel;
    }
    
    gameLoop(currentTime) {
        if (!this.running) return;
        
        // Convert to seconds
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        // Cap delta time to prevent spiral of death
        const cappedDelta = Math.min(deltaTime, 0.25);
        
        if (this.gameState === 'playing' && !this.paused) {
            // Accumulate time for fixed timestep physics
            this.accumulator += cappedDelta;
            
            // Process input
            this.processInput();
            
            // Fixed timestep physics updates
            while (this.accumulator >= this.fixedTimeStep) {
                this.physics.update(this.lander, this.fixedTimeStep);
                this.checkCollisions();
                this.accumulator -= this.fixedTimeStep;
            }
            
            // Update HUD
            this.updateHUD();
        }
        
        // Render (always, even when paused)
        this.renderer.render(this.lander, this.level);
        
        // Continue loop
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    processInput() {
        // Reset thrust
        this.lander.thrustUp = false;
        this.lander.thrustDown = false;
        this.lander.thrustLeft = false;
        this.lander.thrustRight = false;
        
        if (this.lander.fuel <= 0) return;
        
        // Apply thrust based on input
        if (this.input.keys.up) {
            this.lander.thrustUp = true;
        }
        if (this.input.keys.down) {
            this.lander.thrustDown = true;
        }
        if (this.input.keys.left) {
            this.lander.thrustLeft = true;
        }
        if (this.input.keys.right) {
            this.lander.thrustRight = true;
        }
    }
    
    checkCollisions() {
        const lander = this.lander;
        const level = this.level;
        
        // Check if lander is out of bounds
        if (lander.x < 0 || lander.x > this.worldWidth ||
            lander.y < 0 || lander.y > this.worldHeight) {
            this.crash('Lost in space!');
            return;
        }
        
        // Get lander bounds
        const landerBounds = lander.getBounds();
        
        // Check terrain collision
        for (const segment of level.terrain) {
            if (this.lineIntersectsRect(segment.x1, segment.y1, segment.x2, segment.y2, landerBounds)) {
                this.crash('Crashed into terrain!');
                return;
            }
        }
        
        // Check obstacle collision
        for (const obstacle of level.obstacles) {
            if (this.rectIntersectsRect(landerBounds, obstacle)) {
                this.crash('Hit an obstacle!');
                return;
            }
        }
        
        // Check landing on finish platform
        const finishPlatform = level.finishPlatform;
        if (this.isLandingOnPlatform(landerBounds, finishPlatform)) {
            const speed = Math.sqrt(lander.vx * lander.vx + lander.vy * lander.vy);
            if (speed < 50) {
                this.land();
            } else {
                this.crash(`Landed too fast! (${speed.toFixed(1)} m/s)`);
            }
        }
        
        // Check landing on start platform (prevent crash)
        const startPlatform = level.startPlatform;
        if (this.isLandingOnPlatform(landerBounds, startPlatform)) {
            const speed = Math.sqrt(lander.vx * lander.vx + lander.vy * lander.vy);
            if (speed >= 50) {
                this.crash(`Landed too fast! (${speed.toFixed(1)} m/s)`);
            } else {
                // Just stop on start platform
                lander.vy = 0;
                lander.y = startPlatform.y - lander.height / 2;
            }
        }
    }
    
    isLandingOnPlatform(landerBounds, platform) {
        // Check if lander is above and descending onto platform
        const landerBottom = landerBounds.y + landerBounds.height;
        const landerCenterX = landerBounds.x + landerBounds.width / 2;
        
        return landerBottom >= platform.y &&
               landerBottom <= platform.y + 20 &&
               landerCenterX >= platform.x &&
               landerCenterX <= platform.x + platform.width &&
               this.lander.vy >= 0;
    }
    
    lineIntersectsRect(x1, y1, x2, y2, rect) {
        // Check if line segment intersects rectangle
        const left = rect.x;
        const right = rect.x + rect.width;
        const top = rect.y;
        const bottom = rect.y + rect.height;
        
        // Check all four sides of rectangle
        return this.lineIntersectsLine(x1, y1, x2, y2, left, top, right, top) ||
               this.lineIntersectsLine(x1, y1, x2, y2, right, top, right, bottom) ||
               this.lineIntersectsLine(x1, y1, x2, y2, left, bottom, right, bottom) ||
               this.lineIntersectsLine(x1, y1, x2, y2, left, top, left, bottom);
    }
    
    lineIntersectsLine(x1, y1, x2, y2, x3, y3, x4, y4) {
        const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
        if (Math.abs(denom) < 0.0001) return false;
        
        const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
        const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
        
        return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
    }
    
    rectIntersectsRect(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    crash(reason) {
        this.gameState = 'crashed';
        this.lander.crashed = true;
        this.showMessage('💥 CRASHED!', reason + '\n\nPress continue to try again.', 'Try Again');
    }
    
    land() {
        this.gameState = 'landed';
        this.lander.landed = true;
        const nextLevel = this.currentLevel + 1;
        this.showMessage(
            '🎉 LEVEL COMPLETE!', 
            `You successfully landed on level ${this.currentLevel}!\n\nFuel remaining: ${Math.round(this.lander.fuel)}%`,
            `Start Level ${nextLevel}`
        );
    }
    
    showMessage(title, text, buttonText) {
        this.messageTitle.textContent = title;
        this.messageText.textContent = text;
        this.messageButton.textContent = buttonText;
        this.messageOverlay.classList.remove('hidden');
    }
    
    hideMessage() {
        this.messageOverlay.classList.add('hidden');
    }
    
    handleMessageButton() {
        this.hideMessage();
        
        if (this.gameState === 'crashed') {
            // Restart current level
            this.initLevel();
        } else if (this.gameState === 'landed') {
            // Go to next level
            this.currentLevel++;
            this.initLevel();
        }
    }
    
    updateHUD() {
        // Update fuel bar
        this.fuelFill.style.width = `${this.lander.fuel}%`;
        
        // Update velocity display
        const speed = Math.sqrt(this.lander.vx * this.lander.vx + this.lander.vy * this.lander.vy);
        this.velocityDisplay.textContent = speed.toFixed(1);
        
        // Color code velocity
        if (speed < 2) {
            this.velocityDisplay.style.color = '#00ff00';
        } else if (speed < 4) {
            this.velocityDisplay.style.color = '#ffaa00';
        } else {
            this.velocityDisplay.style.color = '#ff4400';
        }
        
        // Update altitude (distance from bottom)
        const altitude = Math.round(this.worldHeight - this.lander.y);
        this.altitudeDisplay.textContent = altitude;
    }
}
