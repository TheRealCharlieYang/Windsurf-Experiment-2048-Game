document.addEventListener('DOMContentLoaded', () => {
    // Game state
    const gridSize = 4;
    let grid = [];
    let score = 0;
    let bestScore = localStorage.getItem('bestScore') || 0;
    let gameOver = false;
    let gameWon = false;
    let canMove = true;
    
    // DOM elements
    const gridContainer = document.querySelector('.grid-container');
    const scoreElement = document.getElementById('score');
    const bestScoreElement = document.getElementById('best-score');
    const newGameButtons = document.querySelectorAll('#new-game, #new-game-2');
    const tryAgainButton = document.getElementById('try-again');
    const keepGoingButton = document.getElementById('keep-going');
    const gameOverElement = document.querySelector('.game-over');
    const gameWonElement = document.querySelector('.game-won');
    
    // Initialize the game
    function initGame() {
        // Reset game state
        grid = Array(gridSize).fill().map(() => Array(gridSize).fill(0));
        score = 0;
        gameOver = false;
        gameWon = false;
        canMove = true;
        
        // Update UI
        updateScore();
        gameOverElement.classList.remove('show');
        gameWonElement.classList.remove('show');
        
        // Clear the grid
        gridContainer.innerHTML = '';
        
        // Create grid cells
        for (let i = 0; i < gridSize * gridSize; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            gridContainer.appendChild(cell);
        }
        
        // Add initial tiles
        addRandomTile();
        addRandomTile();
        
        // Update the grid display
        updateGrid();
    }
    
    // Add a random tile (2 or 4) to an empty cell
    function addRandomTile() {
        const emptyCells = [];
        
        // Find all empty cells
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (grid[row][col] === 0) {
                    emptyCells.push({ row, col });
                }
            }
        }
        
        // If there are empty cells, add a new tile
        if (emptyCells.length > 0) {
            const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            grid[row][col] = Math.random() < 0.9 ? 2 : 4;
            
            // Animate the new tile
            const tile = createTile(row, col, grid[row][col]);
            tile.classList.add('tile-new');
            gridContainer.appendChild(tile);
            
            return true;
        }
        
        return false;
    }
    
    // Create a tile element
    function createTile(row, col, value) {
        const tile = document.createElement('div');
        tile.className = `tile tile-${value}`;
        tile.textContent = value;
        
        // Calculate position based on grid layout
        // Each cell takes up (100% - 45px) / 4 width, plus 15px gap
        const cellWidth = `calc((100% - 45px) / 4)`;
        const gapSize = 15; // 15px gap
        
        tile.style.top = `calc(${row} * (${cellWidth} + ${gapSize}px))`;
        tile.style.left = `calc(${col} * (${cellWidth} + ${gapSize}px))`;
        tile.dataset.row = row;
        tile.dataset.col = col;
        tile.dataset.value = value;
        
        return tile;
    }
    
    // Update the grid display
    function updateGrid() {
        // Remove all tiles
        const tiles = document.querySelectorAll('.tile');
        tiles.forEach(tile => {
            if (!tile.classList.contains('tile-merged') && !tile.classList.contains('tile-new')) {
                tile.remove();
            } else {
                // Remove animation classes after they complete
                setTimeout(() => {
                    tile.classList.remove('tile-new', 'tile-merged');
                }, 200);
            }
        });
        
        // Add current tiles
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (grid[row][col] !== 0) {
                    const tile = createTile(row, col, grid[row][col]);
                    gridContainer.appendChild(tile);
                }
            }
        }
    }
    
    // Update the score display
    function updateScore() {
        scoreElement.textContent = score;
        bestScore = Math.max(score, bestScore);
        bestScoreElement.textContent = bestScore;
        localStorage.setItem('bestScore', bestScore);
    }
    
    // Check if the game is over
    function checkGameOver() {
        // Check for any empty cells
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (grid[row][col] === 0) {
                    return false;
                }
            }
        }
        
        // Check for any possible merges
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const value = grid[row][col];
                
                // Check right neighbor
                if (col < gridSize - 1 && grid[row][col + 1] === value) {
                    return false;
                }
                
                // Check bottom neighbor
                if (row < gridSize - 1 && grid[row + 1][col] === value) {
                    return false;
                }
            }
        }
        
        return true;
    }
    
    // Check if the player has won (reached 2048)
    function checkWin() {
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (grid[row][col] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }
    
    // Move tiles in a direction
    async function moveTiles(direction) {
        if (gameOver || !canMove) return false;
        
        let moved = false;
        const oldGrid = JSON.stringify(grid);
        
        // Create a copy of the grid for animation
        const oldTiles = [];
        document.querySelectorAll('.tile').forEach(tile => {
            oldTiles.push({
                element: tile,
                row: parseInt(tile.dataset.row),
                col: parseInt(tile.dataset.col),
                value: parseInt(tile.dataset.value)
            });
        });
        
        // Process the move
        switch (direction) {
            case 'up':
                moved = moveUp();
                break;
            case 'right':
                moved = moveRight();
                break;
            case 'down':
                moved = moveDown();
                break;
            case 'left':
                moved = moveLeft();
                break;
        }
        
        // If the grid changed, add a new tile and check game state
        if (moved) {
            canMove = false;
            
            // Animate the movement
            await animateTiles(oldTiles, direction);
            
            addRandomTile();
            updateGrid();
            updateScore();
            
            // Check for win condition
            if (!gameWon && checkWin()) {
                gameWon = true;
                gameWonElement.classList.add('show');
            }
            
            // Check for game over
            if (checkGameOver()) {
                gameOver = true;
                gameOverElement.classList.add('show');
            }
            
            canMove = true;
            return true;
        }
        
        return false;
    }
    
    // Animate tiles during movement
    async function animateTiles(oldTiles, direction) {
        return new Promise(resolve => {
            const tiles = document.querySelectorAll('.tile');
            let animationsComplete = 0;
            
            tiles.forEach(tile => {
                const row = parseInt(tile.dataset.row);
                const col = parseInt(tile.dataset.col);
                const value = parseInt(tile.dataset.value);
                
                // Find the old position of this tile
                const oldTile = oldTiles.find(t => t.value === value && 
                    !t.element.classList.contains('tile-merged'));
                
                if (oldTile) {
                    // Calculate the movement direction
                    const gridContainer = document.querySelector('.grid-container');
                    const containerWidth = gridContainer.offsetWidth;
                    const cellSize = (containerWidth - 45) / 4; // 45px total gap (15px * 3)
                    const gapSize = 15;
                    
                    let deltaX = 0;
                    let deltaY = 0;
                    
                    if (direction === 'up') deltaY = (oldTile.row - row) * (cellSize + gapSize);
                    else if (direction === 'right') deltaX = (col - oldTile.col) * (cellSize + gapSize);
                    else if (direction === 'down') deltaY = (row - oldTile.row) * (cellSize + gapSize);
                    else if (direction === 'left') deltaX = (oldTile.col - col) * (cellSize + gapSize);
                    
                    // Apply the transform
                    tile.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
                    
                    // Reset the transform after the animation
                    setTimeout(() => {
                        tile.style.transition = 'transform 0.1s ease-in-out';
                        tile.style.transform = 'translate(0, 0)';
                        
                        // Handle merged tiles
                        if (tile.classList.contains('tile-merged')) {
                            tile.style.zIndex = '30';
                            tile.style.animation = 'pop 0.2s ease';
                        }
                        
                        animationsComplete++;
                        if (animationsComplete === tiles.length) {
                            resolve();
                        }
                    }, 10);
                } else {
                    // This is a new tile
                    tile.style.opacity = '0';
                    tile.style.transform = 'scale(0)';
                    
                    setTimeout(() => {
                        tile.style.transition = 'all 0.2s ease';
                        tile.style.opacity = '1';
                        tile.style.transform = 'scale(1)';
                        
                        animationsComplete++;
                        if (animationsComplete === tiles.length) {
                            resolve();
                        }
                    }, 10);
                }
            });
            
            // In case there are no tiles to animate
            if (tiles.length === 0) {
                resolve();
            }
        });
    }
    
    // Movement helper functions
    function moveUp() {
        let moved = false;
        
        for (let col = 0; col < gridSize; col++) {
            // Process each column from top to bottom
            let lastMergedRow = -1;
            
            for (let row = 1; row < gridSize; row++) {
                if (grid[row][col] !== 0) {
                    let currentRow = row;
                    
                    // Move the tile up as far as possible
                    while (currentRow > 0 && grid[currentRow - 1][col] === 0) {
                        grid[currentRow - 1][col] = grid[currentRow][col];
                        grid[currentRow][col] = 0;
                        currentRow--;
                        moved = true;
                    }
                    
                    // Check for merge with the tile above
                    if (currentRow > 0 && 
                        grid[currentRow - 1][col] === grid[currentRow][col] && 
                        lastMergedRow !== currentRow - 1) {
                        
                        grid[currentRow - 1][col] *= 2;
                        score += grid[currentRow - 1][col];
                        grid[currentRow][col] = 0;
                        lastMergedRow = currentRow - 1;
                        moved = true;
                    }
                }
            }
        }
        
        return moved;
    }
    
    function moveRight() {
        let moved = false;
        
        for (let row = 0; row < gridSize; row++) {
            // Process each row from right to left
            let lastMergedCol = gridSize;
            
            for (let col = gridSize - 2; col >= 0; col--) {
                if (grid[row][col] !== 0) {
                    let currentCol = col;
                    
                    // Move the tile right as far as possible
                    while (currentCol < gridSize - 1 && grid[row][currentCol + 1] === 0) {
                        grid[row][currentCol + 1] = grid[row][currentCol];
                        grid[row][currentCol] = 0;
                        currentCol++;
                        moved = true;
                    }
                    
                    // Check for merge with the tile to the right
                    if (currentCol < gridSize - 1 && 
                        grid[row][currentCol + 1] === grid[row][currentCol] && 
                        lastMergedCol !== currentCol + 1) {
                        
                        grid[row][currentCol + 1] *= 2;
                        score += grid[row][currentCol + 1];
                        grid[row][currentCol] = 0;
                        lastMergedCol = currentCol + 1;
                        moved = true;
                    }
                }
            }
        }
        
        return moved;
    }
    
    function moveDown() {
        let moved = false;
        
        for (let col = 0; col < gridSize; col++) {
            // Process each column from bottom to top
            let lastMergedRow = gridSize;
            
            for (let row = gridSize - 2; row >= 0; row--) {
                if (grid[row][col] !== 0) {
                    let currentRow = row;
                    
                    // Move the tile down as far as possible
                    while (currentRow < gridSize - 1 && grid[currentRow + 1][col] === 0) {
                        grid[currentRow + 1][col] = grid[currentRow][col];
                        grid[currentRow][col] = 0;
                        currentRow++;
                        moved = true;
                    }
                    
                    // Check for merge with the tile below
                    if (currentRow < gridSize - 1 && 
                        grid[currentRow + 1][col] === grid[currentRow][col] && 
                        lastMergedRow !== currentRow + 1) {
                        
                        grid[currentRow + 1][col] *= 2;
                        score += grid[currentRow + 1][col];
                        grid[currentRow][col] = 0;
                        lastMergedRow = currentRow + 1;
                        moved = true;
                    }
                }
            }
        }
        
        return moved;
    }
    
    function moveLeft() {
        let moved = false;
        
        for (let row = 0; row < gridSize; row++) {
            // Process each row from left to right
            let lastMergedCol = -1;
            
            for (let col = 1; col < gridSize; col++) {
                if (grid[row][col] !== 0) {
                    let currentCol = col;
                    
                    // Move the tile left as far as possible
                    while (currentCol > 0 && grid[row][currentCol - 1] === 0) {
                        grid[row][currentCol - 1] = grid[row][currentCol];
                        grid[row][currentCol] = 0;
                        currentCol--;
                        moved = true;
                    }
                    
                    // Check for merge with the tile to the left
                    if (currentCol > 0 && 
                        grid[row][currentCol - 1] === grid[row][currentCol] && 
                        lastMergedCol !== currentCol - 1) {
                        
                        grid[row][currentCol - 1] *= 2;
                        score += grid[row][currentCol - 1];
                        grid[row][currentCol] = 0;
                        lastMergedCol = currentCol - 1;
                        moved = true;
                    }
                }
            }
        }
        
        return moved;
    }
    
    // Event listeners
    document.addEventListener('keydown', async (e) => {
        if (gameOver) return;
        
        switch (e.key) {
            case 'ArrowUp':
                e.preventDefault();
                await moveTiles('up');
                break;
            case 'ArrowRight':
                e.preventDefault();
                await moveTiles('right');
                break;
            case 'ArrowDown':
                e.preventDefault();
                await moveTiles('down');
                break;
            case 'ArrowLeft':
                e.preventDefault();
                await moveTiles('left');
                break;
        }
    });
    
    // Touch controls
    let touchStartX = 0;
    let touchStartY = 0;
    
    document.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });
    
    document.addEventListener('touchend', async (e) => {
        if (gameOver || !touchStartX || !touchStartY) return;
        
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        
        const deltaX = touchEndX - touchStartX;
        const deltaY = touchEndY - touchStartY;
        
        // Determine the direction of the swipe
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            // Horizontal swipe
            if (deltaX > 0) {
                await moveTiles('right');
            } else {
                await moveTiles('left');
            }
        } else {
            // Vertical swipe
            if (deltaY > 0) {
                await moveTiles('down');
            } else {
                await moveTiles('up');
            }
        }
        
        touchStartX = 0;
        touchStartY = 0;
    }, { passive: true });
    
    // Button event listeners
    newGameButtons.forEach(button => {
        button.addEventListener('click', initGame);
    });
    
    tryAgainButton.addEventListener('click', () => {
        gameOver = false;
        initGame();
    });
    
    keepGoingButton.addEventListener('click', () => {
        gameWon = false;
        gameWonElement.classList.remove('show');
    });
    
    // Initialize the game
    initGame();
});
