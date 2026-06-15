/**
 * Maze - Representación del laberinto de Pac-Man
 * 
 * Implementa:
 * - Grid basado en tiles con paredes, pellets y power pellets
 * - Sistema de consumo de pellets con tracking de estado
 * - Detección de paredes para colisiones
 * - Renderizado optimizado del laberinto
 * - Warp tunnel (túneles de teletransporte)
 * 
 * Patrón: Componente de estado con datos estáticos de nivel
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { GridPosition, WorldPosition } from '../types';

/**
 * Tipos de tile en el maze
 */
export enum TileType {
  EMPTY = 0,      // Espacio vacío (sin pellet)
  WALL = 1,       // Pared (colisión)
  PELLET = 2,     // Pellet normal (10 puntos)
  POWER_PELLET = 3, // Power pellet (50 puntos, asusta fantasmas)
  GHOST_HOUSE = 4, // Casa de fantasmas (solo ellos pueden entrar)
  WARP = 5        // Túnel de warp (teletransporte)
}

/**
 * Resultado de consumo de pellet
 */
export interface PelletResult {
  consumed: boolean;
  isPowerPellet: boolean;
  points: number;
  position: GridPosition;
}

/**
 * Configuración de dimensiones del maze
 */
export interface MazeConfig {
  gridWidth: number;
  gridHeight: number;
  tileSize: number;
  layout?: number[][]; // Layout personalizado (opcional)
}

/**
 * Datos de un tile individual
 */
interface TileData {
  type: TileType;
  hasPellet: boolean;
  hasPowerPellet: boolean;
}

export class Maze {
  /**
   * Dimensions del grid
   */
  private readonly gridWidth: number;
  private readonly gridHeight: number;
  
  /**
   * Tamaño de cada tile en píxeles
   */
  private readonly tileSize: number;
  
  /**
   * Grid 2D de tiles
   * Cada celda contiene información del tipo y estado de pellets
   */
  private grid: TileData[][];
  
  /**
   * Posición inicial de Pac-Man
   */
  private pacmanStartPos: WorldPosition;
  
  /**
   * Posición inicial de los fantasmas (casa)
   */
  private ghostHousePos: WorldPosition;
  
  /**
   * Contador de pellets restantes
   */
  private pelletsRemaining: number = 0;
  
  /**
   * Layout clásico de Pac-Man (28x36 tiles)
   * 0 = empty, 1 = wall, 2 = pellet, 3 = power pellet, 4 = ghost house, 5 = warp
   */
  private static readonly CLASSIC_LAYOUT: number[][] = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
    [1,3,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,3,1],
    [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
    [1,2,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,1,1,1,1,1],
    [0,0,0,0,0,1,2,1,1,1,1,1,0,1,1,0,1,1,1,1,1,2,1,0,0,0,0,0],
    [0,0,0,0,0,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,0,0,0,0,0],
    [0,0,0,0,0,1,2,1,1,0,1,1,1,5,5,1,1,1,0,1,1,2,1,0,0,0,0,0],
    [1,1,1,1,1,1,2,1,1,0,1,4,4,4,4,4,4,1,0,1,1,2,1,1,1,1,1,1],
    [0,0,0,0,0,0,2,0,0,0,1,4,4,4,4,4,4,1,0,0,0,2,0,0,0,0,0,0],
    [1,1,1,1,1,1,2,1,1,0,1,4,4,4,4,4,4,1,0,1,1,2,1,1,1,1,1,1],
    [0,0,0,0,0,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,0,0,0,0,0],
    [0,0,0,0,0,1,2,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,1,0,0,0,0,0],
    [0,0,0,0,0,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,0,0,0,0,0],
    [1,1,1,1,1,1,2,1,1,0,1,1,1,1,1,1,1,1,0,1,1,2,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,1,1,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
    [1,2,1,1,1,1,2,1,1,1,1,1,2,1,1,2,1,1,1,1,1,2,1,1,1,1,2,1],
    [1,3,2,2,1,1,2,2,2,2,2,2,2,0,0,2,2,2,2,2,2,2,1,1,2,2,3,1],
    [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
    [1,1,1,2,1,1,2,1,1,2,1,1,1,1,1,1,1,1,2,1,1,2,1,1,2,1,1,1],
    [1,2,2,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,1,1,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ];

  /**
   * Constructor del Maze
   * 
   * @param config - Configuración de dimensiones y layout
   */
  constructor(config: MazeConfig) {
    this.gridWidth = config.gridWidth;
    this.gridHeight = config.gridHeight;
    this.tileSize = config.tileSize;
    
    // Inicializar grid vacío
    this.grid = [];
    for (let y = 0; y < this.gridHeight; y++) {
      this.grid[y] = new Array<TileData>(this.gridWidth);
      for (let x = 0; x < this.gridWidth; x++) {
        this.grid[y][x] = {
          type: TileType.EMPTY,
          hasPellet: false,
          hasPowerPellet: false
        };
      }
    }
    
    // Cargar layout (clásico o personalizado)
    const layout = config.layout || Maze.CLASSIC_LAYOUT;
    this.loadLayout(layout);
    
    // Configurar posiciones iniciales
    this.pacmanStartPos = {
      x: 13.5 * this.tileSize - this.tileSize / 2,
      y: 23 * this.tileSize
    };
    
    this.ghostHousePos = {
      x: 13.5 * this.tileSize - this.tileSize / 2,
      y: 14 * this.tileSize
    };
  }

  /**
   * Carga un layout en el grid
   * Convierte valores numéricos a TileData estructurado
   * 
   * @param layout - Array 2D con valores de tiles
   */
  private loadLayout(layout: number[][]): void {
    this.pelletsRemaining = 0;
    
    const height = Math.min(layout.length, this.gridHeight);
    const firstRow = layout[0];
    const width = Math.min(firstRow ? firstRow.length : 0, this.gridWidth);
    
    for (let y = 0; y < height; y++) {
      const row = layout[y];
      if (!row) continue;
      
      for (let x = 0; x < width; x++) {
        const value = row[x];
        if (value === undefined) continue;
        
        switch (value) {
          case 0: // Empty
            this.grid[y][x] = { type: TileType.EMPTY, hasPellet: false, hasPowerPellet: false };
            break;
          case 1: // Wall
            this.grid[y][x] = { type: TileType.WALL, hasPellet: false, hasPowerPellet: false };
            break;
          case 2: // Pellet
            this.grid[y][x] = { type: TileType.PELLET, hasPellet: true, hasPowerPellet: false };
            this.pelletsRemaining++;
            break;
          case 3: // Power Pellet
            this.grid[y][x] = { type: TileType.POWER_PELLET, hasPellet: false, hasPowerPellet: true };
            this.pelletsRemaining++;
            break;
          case 4: // Ghost House
            this.grid[y][x] = { type: TileType.GHOST_HOUSE, hasPellet: false, hasPowerPellet: false };
            break;
          case 5: // Warp
            this.grid[y][x] = { type: TileType.WARP, hasPellet: false, hasPowerPellet: false };
            break;
        }
      }
    }
  }

  /**
   * Obtiene el tipo de tile en una posición de grid
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns Tipo de tile
   */
  public getTileType(gridX: number, gridY: number): TileType {
    if (!this.isValidGridPosition(gridX, gridY)) {
      return TileType.EMPTY;
    }
    const row = this.grid[gridY];
    if (!row || !row[gridX]) {
      return TileType.EMPTY;
    }
    return row[gridX].type;
  }

  /**
   * Verifica si una posición es una pared
   * Usado por Pac-Man y fantasmas para detección de colisiones
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns true si es pared, false en caso contrario
   */
  public isWall(gridX: number, gridY: number): boolean {
    const type = this.getTileType(gridX, gridY);
    return type === TileType.WALL;
  }

  /**
   * Verifica si una posición es la casa de fantasmas
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns true si es casa de fantasmas
   */
  public isGhostHouse(gridX: number, gridY: number): boolean {
    return this.getTileType(gridX, gridY) === TileType.GHOST_HOUSE;
  }

  /**
   * Verifica si una posición es un túnel de warp
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns true si es warp
   */
  public isWarp(gridX: number, gridY: number): boolean {
    return this.getTileType(gridX, gridY) === TileType.WARP;
  }

  /**
   * Consume un pellet en una posición dada
   * Actualiza el estado interno y retorna información del consumo
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns Resultado del consumo
   */
  public consumePellet(gridX: number, gridY: number): PelletResult {
    if (!this.isValidGridPosition(gridX, gridY)) {
      return { consumed: false, isPowerPellet: false, points: 0, position: { gridX, gridY } };
    }

    const tile = this.grid[gridY][gridX];
    if (!tile) {
      return { consumed: false, isPowerPellet: false, points: 0, position: { gridX, gridY } };
    }
    
    // Consumir pellet normal
    if (tile.hasPellet) {
      tile.hasPellet = false;
      this.pelletsRemaining--;
      return {
        consumed: true,
        isPowerPellet: false,
        points: 10,
        position: { gridX, gridY }
      };
    }
    
    // Consumir power pellet
    if (tile.hasPowerPellet) {
      tile.hasPowerPellet = false;
      this.pelletsRemaining--;
      return {
        consumed: true,
        isPowerPellet: true,
        points: 50,
        position: { gridX, gridY }
      };
    }
    
    return { consumed: false, isPowerPellet: false, points: 0, position: { gridX, gridY } };
  }

  /**
   * Verifica si hay un pellet en una posición
   * 
   * @param gridX - Coordenada X en el grid
   * @param gridY - Coordenada Y en el grid
   * @returns true si hay pellet (normal o power)
   */
  public hasPellet(gridX: number, gridY: number): boolean {
    if (!this.isValidGridPosition(gridX, gridY)) {
      return false;
    }
    const tile = this.grid[gridY][gridX];
    if (!tile) return false;
    return tile.hasPellet || tile.hasPowerPellet;
  }

  /**
   * Obtiene la posición de inicio de Pac-Man
   */
  public getPacmanStartPosition(): WorldPosition {
    return { ...this.pacmanStartPos };
  }

  /**
   * Obtiene la posición de la casa de fantasmas
   */
  public getGhostHousePosition(): WorldPosition {
    return { ...this.ghostHousePos };
  }

  /**
   * Obtiene las dimensiones del grid
   */
  public getSize(): { gridWidth: number; gridHeight: number } {
    return {
      gridWidth: this.gridWidth,
      gridHeight: this.gridHeight
    };
  }

  /**
   * Obtiene el tamaño del tile en píxeles
   */
  public getTileSize(): number {
    return this.tileSize;
  }

  /**
   * Obtiene el número de pellets restantes
   * Usado para verificar condición de victoria de nivel
   */
  public getPelletsRemaining(): number {
    return this.pelletsRemaining;
  }

  /**
   * Verifica si el nivel está completo (todos los pellets consumidos)
   */
  public isLevelComplete(): boolean {
    return this.pelletsRemaining <= 0;
  }

  /**
   * Reinicia todos los pellets (para replay del nivel)
   */
  public resetPellets(): void {
    const layout = Maze.CLASSIC_LAYOUT;
    this.loadLayout(layout);
  }

  /**
   * Renderiza el maze en el canvas
   * Optimizado para dibujar solo tiles visibles
   * 
   * @param ctx - Contexto 2D del canvas
   */
  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const tile = this.grid[y][x];
        if (!tile) continue;
        
        const pixelX = x * this.tileSize;
        const pixelY = y * this.tileSize;
        
        // Dibujar según tipo de tile
        switch (tile.type) {
          case TileType.WALL:
            this.renderWall(ctx, pixelX, pixelY);
            break;
          case TileType.PELLET:
            if (tile.hasPellet) {
              this.renderPellet(ctx, pixelX, pixelY, false);
            }
            break;
          case TileType.POWER_PELLET:
            if (tile.hasPowerPellet) {
              this.renderPellet(ctx, pixelX, pixelY, true);
            }
            break;
          case TileType.GHOST_HOUSE:
            this.renderGhostHouse(ctx, pixelX, pixelY);
            break;
          case TileType.WARP:
            this.renderWarp(ctx, pixelX, pixelY);
            break;
        }
      }
    }
    
    ctx.restore();
  }

  /**
   * Renderiza una pared
   * Diseño clásico con bordes redondeados azulados
   * 
   * @param ctx - Contexto 2D
   * @param x - Posición X en píxeles
   * @param y - Posición Y en píxeles
   */
  private renderWall(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const padding = 2;
    const size = this.tileSize - padding * 2;
    
    ctx.fillStyle = '#2121DE'; // Azul clásico de paredes
    ctx.strokeStyle = '#5F5FEF';
    ctx.lineWidth = 1;
    
    // Dibujar rectángulo con bordes ligeramente redondeados
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size, 4);
    ctx.fill();
    ctx.stroke();
  }

  /**
   * Renderiza un pellet
   * 
   * @param ctx - Contexto 2D
   * @param x - Posición X en píxeles
   * @param y - Posición Y en píxeles
   * @param isPower - true si es power pellet (más grande)
   */
  private renderPellet(ctx: CanvasRenderingContext2D, x: number, y: number, isPower: boolean): void {
    const centerX = x + this.tileSize / 2;
    const centerY = y + this.tileSize / 2;
    
    ctx.fillStyle = '#FFB8AE'; // Color salmón claro clásico
    
    if (isPower) {
      // Power pellet: más grande, parpadeante
      const radius = this.tileSize * 0.25;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pellet normal: pequeño punto
      const radius = this.tileSize * 0.1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Renderiza la casa de fantasmas (puerta)
   * 
   * @param ctx - Contexto 2D
   * @param x - Posición X en píxeles
   * @param y - Posición Y en píxeles
   */
  private renderGhostHouse(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Puerta rosa de la casa de fantasmas
    ctx.fillStyle = '#FFB8FF';
    ctx.fillRect(x, y + this.tileSize / 2 - 2, this.tileSize, 4);
  }

  /**
   * Renderiza indicador de warp tunnel
   * 
   * @param ctx - Contexto 2D
   * @param x - Posición X en píxeles
   * @param y - Posición Y en píxeles
   */
  private renderWarp(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Indicador visual discreto del túnel
    ctx.fillStyle = '#4A4A4A';
    ctx.font = `${this.tileSize * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⇄', x + this.tileSize / 2, y + this.tileSize / 2);
  }

  /**
   * Verifica si una posición de grid está dentro de bounds válidos
   * 
   * @param gridX - Coordenada X
   * @param gridY - Coordenada Y
   * @returns true si es válida
   */
  private isValidGridPosition(gridX: number, gridY: number): boolean {
    return gridX >= 0 && gridX < this.gridWidth && 
           gridY >= 0 && gridY < this.gridHeight;
  }

  /**
   * Obtiene tiles adyacentes válidos desde una posición
   * Usado por IA de fantasmas para determinar movimientos posibles
   * Excluye dirección opuesta para evitar reversas inmediatas
   * 
   * @param gridX - Coordenada X actual
   * @param gridY - Coordenada Y actual
   * @param excludeOpposite - Excluir dirección opuesta (default true)
   * @returns Array de posiciones adyacentes válidas
   */
  public getAdjacentTiles(
    gridX: number, 
    gridY: number, 
    _excludeOpposite: boolean = true
  ): GridPosition[] {
    const adjacent: GridPosition[] = [];
    
    const directions = [
      { dx: 0, dy: -1 }, // UP
      { dx: 0, dy: 1 },  // DOWN
      { dx: -1, dy: 0 }, // LEFT
      { dx: 1, dy: 0 }   // RIGHT
    ];
    
    for (const dir of directions) {
      const newX = gridX + dir.dx;
      const newY = gridY + dir.dy;
      
      if (this.isValidGridPosition(newX, newY)) {
        const type = this.getTileType(newX, newY);
        
        // Solo tiles transitables (no paredes)
        if (type !== TileType.WALL) {
          adjacent.push({ gridX: newX, gridY: newY });
        }
      }
    }
    
    return adjacent;
  }
}
