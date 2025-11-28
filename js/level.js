export class Level {
    constructor(width, height, levelNumber) {
        this.width = width;
        this.height = height;
        this.levelNumber = levelNumber;
        
        // Platforms
        this.startPlatform = null;
        this.finishPlatform = null;
        
        // Terrain (array of line segments)
        this.terrain = [];
        
        // Obstacles
        this.obstacles = [];
        
        // Stars for background
        this.stars = [];
        
        // Generate the level
        this.generate();
    }
    
    generate() {
        // Seed random based on level for reproducibility (optional)
        const difficulty = Math.min(this.levelNumber, 10);
        
        // Generate stars
        this.generateStars();
        
        // Generate platforms
        this.generatePlatforms(difficulty);
        
        // Generate terrain
        this.generateTerrain(difficulty);
        
        // Generate obstacles
        this.generateObstacles(difficulty);
    }
    
    generateStars() {
        const numStars = 150;
        for (let i = 0; i < numStars; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height * 0.8,
                size: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.5
            });
        }
    }
    
    generatePlatforms(difficulty) {
        const platformWidth = Math.max(80, 120 - difficulty * 4);
        const platformHeight = 10;
        
        // Start platform - always on the left side
        const startX = 50 + Math.random() * 100;
        const startY = this.height - 150 - Math.random() * 200;
        this.startPlatform = {
            x: startX,
            y: startY,
            width: platformWidth + 20, // Start platform slightly bigger
            height: platformHeight,
            type: 'start'
        };
        
        // Finish platform - on the right side, varying height
        const finishX = this.width - 150 - Math.random() * 100;
        const finishY = this.height - 100 - Math.random() * 400;
        this.finishPlatform = {
            x: finishX,
            y: finishY,
            width: platformWidth,
            height: platformHeight,
            type: 'finish'
        };
    }
    
    generateTerrain(difficulty) {
        // Generate bottom terrain using midpoint displacement
        const points = [];
        const segments = 20 + difficulty * 2;
        const baseHeight = this.height - 50;
        const variation = 100 + difficulty * 20;
        
        // Generate control points
        for (let i = 0; i <= segments; i++) {
            const x = (i / segments) * this.width;
            let y = baseHeight - Math.random() * variation;
            
            // Make sure terrain doesn't overlap platforms
            if (this.isNearPlatform(x, y)) {
                y = baseHeight + 20;
            }
            
            points.push({ x, y });
        }
        
        // Ensure terrain connects to bottom at edges
        points[0].y = this.height + 10;
        points[points.length - 1].y = this.height + 10;
        
        // Create terrain segments from points
        for (let i = 0; i < points.length - 1; i++) {
            this.terrain.push({
                x1: points[i].x,
                y1: points[i].y,
                x2: points[i + 1].x,
                y2: points[i + 1].y
            });
        }
        
        // Add some ceiling hazards at higher difficulties
        if (difficulty >= 3) {
            this.generateCeilingHazards(difficulty);
        }
        
        // Add side walls
        this.terrain.push({ x1: 0, y1: 0, x2: 0, y2: this.height });
        this.terrain.push({ x1: this.width, y1: 0, x2: this.width, y2: this.height });
    }
    
    isNearPlatform(x, y) {
        const margin = 60;
        
        // Check start platform
        if (this.startPlatform) {
            if (x >= this.startPlatform.x - margin && 
                x <= this.startPlatform.x + this.startPlatform.width + margin &&
                y <= this.startPlatform.y + margin) {
                return true;
            }
        }
        
        // Check finish platform
        if (this.finishPlatform) {
            if (x >= this.finishPlatform.x - margin && 
                x <= this.finishPlatform.x + this.finishPlatform.width + margin &&
                y <= this.finishPlatform.y + margin) {
                return true;
            }
        }
        
        return false;
    }
    
    generateCeilingHazards(difficulty) {
        const numHazards = Math.floor(difficulty / 2);
        
        for (let i = 0; i < numHazards; i++) {
            const x = 200 + Math.random() * (this.width - 400);
            const length = 50 + Math.random() * 100;
            const depth = 30 + Math.random() * 80;
            
            // Stalactite shape
            this.terrain.push({ x1: x, y1: 0, x2: x - length/2, y2: depth });
            this.terrain.push({ x1: x, y1: 0, x2: x + length/2, y2: depth });
            this.terrain.push({ x1: x - length/2, y1: depth, x2: x, y2: depth + 40 });
            this.terrain.push({ x1: x + length/2, y1: depth, x2: x, y2: depth + 40 });
        }
    }
    
    generateObstacles(difficulty) {
        if (difficulty < 2) return;
        
        const numObstacles = Math.floor((difficulty - 1) / 2);
        
        for (let i = 0; i < numObstacles; i++) {
            let attempts = 0;
            let obstacle = null;
            
            while (attempts < 20 && !obstacle) {
                const x = 250 + Math.random() * (this.width - 500);
                const y = 150 + Math.random() * (this.height - 400);
                const width = 30 + Math.random() * 50;
                const height = 30 + Math.random() * 50;
                
                const candidate = { x, y, width, height };
                
                // Check if obstacle is not near platforms or other obstacles
                if (!this.isNearPlatform(x + width/2, y + height/2) &&
                    !this.obstacles.some(obs => this.rectanglesOverlap(candidate, obs, 50))) {
                    obstacle = candidate;
                }
                
                attempts++;
            }
            
            if (obstacle) {
                this.obstacles.push(obstacle);
            }
        }
    }
    
    rectanglesOverlap(rect1, rect2, margin = 0) {
        return rect1.x - margin < rect2.x + rect2.width + margin &&
               rect1.x + rect1.width + margin > rect2.x - margin &&
               rect1.y - margin < rect2.y + rect2.height + margin &&
               rect1.y + rect1.height + margin > rect2.y - margin;
    }
}
