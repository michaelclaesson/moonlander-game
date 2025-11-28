export class Physics {
    constructor() {
        // Moon gravity (1.62 m/s² on the Moon, scaled for gameplay)
        this.gravity = 40; // pixels/s² (adjusted for fun gameplay)
        
        // Air resistance (minimal on moon, but helps with control)
        this.drag = 0.01;
    }
    
    update(lander, deltaTime) {
        if (lander.crashed || lander.landed) return;
        
        // Consume fuel and get thrust
        lander.consumeFuel(deltaTime);
        const thrust = lander.getThrust();
        
        // Apply gravity
        let ay = this.gravity;
        let ax = 0;
        
        // Apply thrust
        ax += thrust.x;
        ay += thrust.y;
        
        // Apply drag (velocity-dependent resistance)
        const speed = Math.sqrt(lander.vx * lander.vx + lander.vy * lander.vy);
        if (speed > 0) {
            const dragForce = this.drag * speed * speed;
            const dragX = (lander.vx / speed) * dragForce;
            const dragY = (lander.vy / speed) * dragForce;
            
            // Drag opposes velocity
            ax -= Math.sign(lander.vx) * Math.min(Math.abs(dragX), Math.abs(lander.vx / deltaTime));
            ay -= Math.sign(lander.vy) * Math.min(Math.abs(dragY), Math.abs(lander.vy / deltaTime));
        }
        
        // Update velocity (v = v0 + a*t)
        lander.vx += ax * deltaTime;
        lander.vy += ay * deltaTime;
        
        // Clamp maximum velocity for stability
        const maxVelocity = 500;
        const currentSpeed = Math.sqrt(lander.vx * lander.vx + lander.vy * lander.vy);
        if (currentSpeed > maxVelocity) {
            const scale = maxVelocity / currentSpeed;
            lander.vx *= scale;
            lander.vy *= scale;
        }
        
        // Update position (x = x0 + v*t)
        lander.x += lander.vx * deltaTime;
        lander.y += lander.vy * deltaTime;
        
        // Update visual effects
        lander.thrustFlicker = Math.random();
    }
}
