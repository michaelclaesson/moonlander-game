export class Lander {
    constructor(x, y) {
        // Position (center of lander)
        this.x = x;
        this.y = y;
        
        // Dimensions
        this.width = 40;
        this.height = 50;
        
        // Velocity
        this.vx = 0;
        this.vy = 0;
        
        // Thrust state
        this.thrustUp = false;
        this.thrustDown = false;
        this.thrustLeft = false;
        this.thrustRight = false;
        
        // Thrust power (acceleration in m/s²)
        this.mainThrustPower = 150;    // Main upward thruster
        this.sideThrustPower = 80;     // Side thrusters
        this.reverseThrustPower = 60;  // Downward thruster (weaker)
        
        // Fuel (percentage)
        this.fuel = 100;
        this.fuelConsumption = 2; // percent per second of thrusting
        
        // State
        this.crashed = false;
        this.landed = false;
        
        // Visual effects
        this.thrustFlicker = 0;
    }
    
    getBounds() {
        return {
            x: this.x - this.width / 2,
            y: this.y - this.height / 2,
            width: this.width,
            height: this.height
        };
    }
    
    consumeFuel(deltaTime) {
        let consumption = 0;
        
        if (this.thrustUp) consumption += this.fuelConsumption;
        if (this.thrustDown) consumption += this.fuelConsumption * 0.5;
        if (this.thrustLeft) consumption += this.fuelConsumption * 0.6;
        if (this.thrustRight) consumption += this.fuelConsumption * 0.6;
        
        this.fuel -= consumption * deltaTime;
        this.fuel = Math.max(0, this.fuel);
        
        return this.fuel > 0;
    }
    
    getThrust() {
        let thrustX = 0;
        let thrustY = 0;
        
        if (this.fuel <= 0) {
            return { x: 0, y: 0 };
        }
        
        // Up thrust (main engine - pushes up, so negative Y)
        if (this.thrustUp) {
            thrustY -= this.mainThrustPower;
        }
        
        // Down thrust (reverse - pushes down, so positive Y)
        if (this.thrustDown) {
            thrustY += this.reverseThrustPower;
        }
        
        // Left key = thrust from right side = push left (negative X)
        if (this.thrustLeft) {
            thrustX -= this.sideThrustPower;
        }
        
        // Right key = thrust from left side = push right (positive X)
        if (this.thrustRight) {
            thrustX += this.sideThrustPower;
        }
        
        return { x: thrustX, y: thrustY };
    }
    
    isThrusting() {
        return this.thrustUp || this.thrustDown || this.thrustLeft || this.thrustRight;
    }
}
