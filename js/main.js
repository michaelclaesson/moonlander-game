import { Game } from './game.js';

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const startScreen = document.getElementById('start-screen');
    const startButton = document.getElementById('start-button');
    
    // Create game instance
    const game = new Game(canvas);
    
    // Handle start button
    startButton.addEventListener('click', () => {
        startScreen.classList.add('hidden');
        game.start();
    });
    
    // Handle window resize
    window.addEventListener('resize', () => {
        game.resize();
    });
});
