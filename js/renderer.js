export class Renderer {
    constructor(ctx, game) {
        this.ctx = ctx;
        this.game = game;
    }
    
    render(lander, level) {
        const ctx = this.ctx;
        const scale = this.game.scale;
        
        // Clear canvas
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, this.game.canvas.width, this.game.canvas.height);
        
        // Save context and apply scaling
        ctx.save();
        ctx.scale(scale, scale);
        
        // Draw stars
        this.drawStars(level);
        
        // Draw terrain
        this.drawTerrain(level);
        
        // Draw platforms
        this.drawPlatform(level.startPlatform, '#00ff00', 'START');
        this.drawPlatform(level.finishPlatform, '#ff6600', 'FINISH');
        
        // Draw obstacles
        this.drawObstacles(level);
        
        // Draw lander
        this.drawLander(lander);
        
        // Restore context
        ctx.restore();
    }
    
    drawStars(level) {
        const ctx = this.ctx;
        
        for (const star of level.stars) {
            ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    drawTerrain(level) {
        const ctx = this.ctx;
        
        // Draw filled terrain
        ctx.fillStyle = '#2a2a3a';
        ctx.strokeStyle = '#4a4a6a';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(0, this.game.worldHeight);
        
        for (const segment of level.terrain) {
            // Skip wall segments for filled terrain
            if (segment.x1 === segment.x2) continue;
            ctx.lineTo(segment.x1, segment.y1);
        }
        
        ctx.lineTo(this.game.worldWidth, this.game.worldHeight);
        ctx.closePath();
        ctx.fill();
        
        // Draw terrain outline
        ctx.strokeStyle = '#6a6a8a';
        ctx.lineWidth = 3;
        
        for (const segment of level.terrain) {
            ctx.beginPath();
            ctx.moveTo(segment.x1, segment.y1);
            ctx.lineTo(segment.x2, segment.y2);
            ctx.stroke();
        }
    }
    
    drawPlatform(platform, color, label) {
        const ctx = this.ctx;
        
        // Platform glow
        ctx.shadowColor = color;
        ctx.shadowBlur = 20;
        
        // Platform base
        ctx.fillStyle = color;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        
        // Platform top highlight
        ctx.fillStyle = '#ffffff';
        ctx.fillRect( platform.x, platform.y, platform.width, 2);
        
        // Reset shadow
        ctx.shadowBlur = 0;
        
        // Platform supports
        ctx.fillStyle = '#444';
        const supportWidth = 8;
        ctx.fillRect(platform.x + 10, platform.y + platform.height, supportWidth, 20);
        ctx.fillRect(platform.x + platform.width - 10 - supportWidth, platform.y + platform.height, supportWidth, 20);
        
        // Label
        ctx.fillStyle = color;
        ctx.font = 'bold 14px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText(label, platform.x + platform.width / 2, platform.y - 10);
    }
    
    drawObstacles(level) {
        const ctx = this.ctx;
        
        ctx.fillStyle = '#ff4444';
        ctx.strokeStyle = '#ff6666';
        ctx.lineWidth = 2;
        
        for (const obstacle of level.obstacles) {
            // Obstacle glow
            ctx.shadowColor = '#ff0000';
            ctx.shadowBlur = 10;
            
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            
            // Hazard stripes
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#880000';
            const stripeWidth = 8;
            for (let x = obstacle.x; x < obstacle.x + obstacle.width; x += stripeWidth * 2) {
                ctx.fillRect(x, obstacle.y, stripeWidth, obstacle.height);
            }
            ctx.fillStyle = '#ff4444';
        }
        
        ctx.shadowBlur = 0;
    }
    
    drawLander(lander) {
        const ctx = this.ctx;
        const x = lander.x;
        const y = lander.y;
        const w = lander.width;
        const h = lander.height;
        
        if (lander.crashed) {
            this.drawExplosion(x, y);
            return;
        }
        
        // Check if any thrust is active
        const isThrusting = lander.fuel > 0 && (lander.thrustUp || lander.thrustDown || lander.thrustLeft || lander.thrustRight);
        
        // Calculate velocity-based tilt (lean in direction of travel)
        const maxTilt = 0.25; // ~14 degrees max tilt
        const tiltFactor = 0.003; // How much velocity affects tilt
        const velocityTilt = Math.max(-maxTilt, Math.min(maxTilt, lander.vx * tiltFactor));
        
        // Always apply velocity-based rotation
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(velocityTilt);
        
        // Apply additional vibration and scale when thrusting
        if (isThrusting) {
            // Tiny random vibration
            const vibrationAmount = 0.8;
            const offsetX = (Math.random() - 0.5) * vibrationAmount;
            const offsetY = (Math.random() - 0.5) * vibrationAmount;
            ctx.translate(offsetX, offsetY);
            
            // Subtle rotation vibration (z-axis)
            const rotationAmount = (Math.random() - 0.5) * 0.03; // ~1.7 degrees max
            ctx.rotate(rotationAmount);
            
            // Subtle scale pulsing (1.0 to 1.02)
            const scaleAmount = 1.0 + Math.random() * 0.02;
            ctx.scale(scaleAmount, scaleAmount);
        }
        
        ctx.translate(-x, -y);
        
        // Draw thrust flames (now within rotated context, behind lander)
        this.drawThrust(lander);
        
        // Lander body
        ctx.fillStyle = '#c0c0c0';
        ctx.strokeStyle = '#808080';
        ctx.lineWidth = 2;
        
        // Main body (rounded rectangle)
        ctx.beginPath();
        ctx.roundRect(x - w/2 + 5, y - h/2 + 10, w - 10, h - 25, 5);
        ctx.fill();
        ctx.stroke();
        
        // Cockpit window
        ctx.fillStyle = '#4488ff';
        ctx.beginPath();
        ctx.arc(x, y - h/2 + 25, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2266cc';
        ctx.stroke();
        
        // Cockpit reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(x - 3, y - h/2 + 22, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Landing legs
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 3;
        
        // Left leg
        ctx.beginPath();
        ctx.moveTo(x - w/2 + 8, y + h/2 - 15);
        ctx.lineTo(x - w/2 - 5, y + h/2);
        ctx.stroke();
        
        // Right leg
        ctx.beginPath();
        ctx.moveTo(x + w/2 - 8, y + h/2 - 15);
        ctx.lineTo(x + w/2 + 5, y + h/2);
        ctx.stroke();
        
        // Foot pads
        ctx.fillStyle = '#444444';
        ctx.fillRect(x - w/2 - 10, y + h/2 - 3, 12, 6);
        ctx.fillRect(x + w/2 - 2, y + h/2 - 3, 12, 6);
        
        // Engine nozzle
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.moveTo(x - 8, y + h/2 - 15);
        ctx.lineTo(x + 8, y + h/2 - 15);
        ctx.lineTo(x + 12, y + h/2 - 5);
        ctx.lineTo(x - 12, y + h/2 - 5);
        ctx.closePath();
        ctx.fill();
        
        // Side thrusters
        ctx.fillStyle = '#666666';
        // Left thruster
        ctx.fillRect(x - w/2 - 3, y - 5, 8, 12);
        // Right thruster
        ctx.fillRect(x + w/2 - 5, y - 5, 8, 12);
        
        // Top thruster
        ctx.fillRect(x - 6, y - h/2 + 5, 12, 8);
        
        // Restore context (rotation/vibration/scale was applied)
        ctx.restore();
    }
    
    drawThrust(lander) {
        const ctx = this.ctx;
        const x = lander.x;
        const y = lander.y;
        const w = lander.width;
        const h = lander.height;
        const flicker = 0.7 + lander.thrustFlicker * 0.3;
        
        // Main thrust (downward flame when thrusting up)
        if (lander.thrustUp && lander.fuel > 0) {
            const flameHeight = 30 + Math.random() * 20;
            const gradient = ctx.createLinearGradient(x, y + h/2 - 5, x, y + h/2 + flameHeight);
            gradient.addColorStop(0, `rgba(255, 255, 200, ${flicker})`);
            gradient.addColorStop(0.3, `rgba(255, 200, 50, ${flicker})`);
            gradient.addColorStop(0.6, `rgba(255, 100, 0, ${flicker * 0.8})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(x - 10, y + h/2 - 5);
            ctx.lineTo(x + 10, y + h/2 - 5);
            ctx.lineTo(x + 5 + Math.random() * 5, y + h/2 + flameHeight);
            ctx.lineTo(x - 5 - Math.random() * 5, y + h/2 + flameHeight);
            ctx.closePath();
            ctx.fill();
        }
        
        // Reverse thrust (upward flame when thrusting down)
        if (lander.thrustDown && lander.fuel > 0) {
            const flameHeight = 15 + Math.random() * 10;
            const gradient = ctx.createLinearGradient(x, y - h/2 + 13, x, y - h/2 - flameHeight);
            gradient.addColorStop(0, `rgba(255, 255, 200, ${flicker})`);
            gradient.addColorStop(0.5, `rgba(255, 150, 0, ${flicker * 0.7})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(x - 5, y - h/2 + 13);
            ctx.lineTo(x + 5, y - h/2 + 13);
            ctx.lineTo(x + 2, y - h/2 - flameHeight);
            ctx.lineTo(x - 2, y - h/2 - flameHeight);
            ctx.closePath();
            ctx.fill();
        }
        
        // Left thrust (flame going right when moving left)
        if (lander.thrustLeft && lander.fuel > 0) {
            const flameWidth = 15 + Math.random() * 10;
            const gradient = ctx.createLinearGradient(x + w/2, y, x + w/2 + flameWidth, y);
            gradient.addColorStop(0, `rgba(255, 255, 200, ${flicker})`);
            gradient.addColorStop(0.5, `rgba(255, 150, 0, ${flicker * 0.7})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(x + w/2 + 3, y - 3);
            ctx.lineTo(x + w/2 + 3, y + 5);
            ctx.lineTo(x + w/2 + flameWidth, y + 1);
            ctx.closePath();
            ctx.fill();
        }
        
        // Right thrust (flame going left when moving right)
        if (lander.thrustRight && lander.fuel > 0) {
            const flameWidth = 15 + Math.random() * 10;
            const gradient = ctx.createLinearGradient(x - w/2, y, x - w/2 - flameWidth, y);
            gradient.addColorStop(0, `rgba(255, 255, 200, ${flicker})`);
            gradient.addColorStop(0.5, `rgba(255, 150, 0, ${flicker * 0.7})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(x - w/2 - 3, y - 3);
            ctx.lineTo(x - w/2 - 3, y + 5);
            ctx.lineTo(x - w/2 - flameWidth, y + 1);
            ctx.closePath();
            ctx.fill();
        }
    }
    
    drawExplosion(x, y) {
        const ctx = this.ctx;
        const time = Date.now() / 100;
        
        // Multiple explosion particles
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2 + time;
            const distance = 20 + Math.sin(time * 2 + i) * 15;
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            const size = 8 + Math.random() * 8;
            
            const gradient = ctx.createRadialGradient(px, py, 0, px, py, size);
            gradient.addColorStop(0, 'rgba(255, 255, 200, 0.9)');
            gradient.addColorStop(0.4, 'rgba(255, 150, 0, 0.7)');
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(px, py, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Central flash
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 30);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
    }
}
