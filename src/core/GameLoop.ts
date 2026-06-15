/**
 * GameLoop - Motor principal del juego
 * 
 * Implementa el patrón Game Loop clásico con deltaTime fijo/variable,
 * gestión de estados y coordinación de todos los sistemas.
 * 
 * Responsabilidades:
 * - Controlar el ciclo de actualización y renderizado
 * - Gestionar transiciones de estado (MENU, PLAYING, GAME_OVER)
 * - Coordinar entidades, input y renderizado
 * - Manejar timing preciso con requestAnimationFrame
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { GameState, Direction, GridPosition, GameConfig } from '../types';
import { InputManager } from './InputManager';
import { Renderer } from './Renderer';
import { Entity } from '../entities/Entity';
import { Ghost } from '../entities/Ghost';

/**
 * Configuración por defecto del juego
 * Valores balanceados para experiencia clásica
 */
const DEFAULT_CONFIG: GameConfig = {
  tileSize: 20,
  gridWidth: 28,
  gridHeight: 31,
  pacmanSpeed: 10, // tiles por segundo
  ghostSpeed: 9,
  frightenedGhostSpeed: 5,
  frightenedDuration: 8000, // 8 segundos
  scatterInterval: 7000,
  chaseInterval: 20000
};

export class GameLoop {
  /**
   * Estado actual del juego
   */
  private state: GameState = GameState.MENU;
  
  /**
   * Configuración del juego
   */
  private config: GameConfig;
  
  /**
   * Sistemas principales
   */
  private inputManager: InputManager;
  private renderer: Renderer;
  
  /**
   * Entidades activas
   */
  private entities: Entity[] = [];
  private ghosts: Ghost[] = [];
  
  /**
   * Timing del loop
   */
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly fixedDeltaTime: number = 1 / 60; // 60 FPS lógico
  
  /**
   * Datos de juego
   */
  private score: number = 0;
  private highScore: number = 0;
  private lives: number = 3;
  private level: number = 1;
  
  /**
   * Posición de Pac-Man en grid (para IA de fantasmas)
   */
  private pacmanGridPosition: GridPosition | null = null;
  
  /**
   * Referencia a Pac-Man (se asignará cuando se implemente la clase)
   */
  private pacman: Entity | null = null;

  /**
   * Constructor inicializa todos los sistemas
   * 
   * @param canvasId - ID del canvas DOM element
   * @param config - Configuración opcional (sobreescribe defaults)
   */
  constructor(
    canvasId: string,
    config: Partial<GameConfig> = {}
  ) {
    // Merge de configuración
    this.config = { ...DEFAULT_CONFIG, ...config };
    
    // Inicializar sistemas
    this.inputManager = new InputManager();
    this.renderer = new Renderer(canvasId, {
      canvasWidth: this.config.tileSize * this.config.gridWidth,
      canvasHeight: this.config.tileSize * this.config.gridHeight + 50, // Extra para HUD
      backgroundColor: '#000000'
    });
    
    // Configurar callbacks de input
    this.setupInputHandlers();
    
    console.log('[GameLoop] Initialized with config:', this.config);
  }

  /**
   * Configura handlers de input para control del juego
   */
  private setupInputHandlers(): void {
    // Suscribirse a cambios de dirección para Pac-Man
    this.inputManager.subscribe((direction) => {
      if (this.pacman && this.state === GameState.PLAYING) {
        this.pacman.direction = direction;
      }
    });
  }

  /**
   * Inicia el game loop
   * Debe llamarse después de inicializar todas las entidades
   */
  public start(): void {
    if (this.lastTime !== 0) {
      console.warn('[GameLoop] Already running');
      return;
    }
    
    this.lastTime = performance.now();
    this.state = GameState.MENU;
    
    // Iniciar loop con requestAnimationFrame
    requestAnimationFrame(this.loop.bind(this));
    
    console.log('[GameLoop] Started');
  }

  /**
   * Loop principal del juego
   * Implementa fixed timestep para lógica, variable para render
   * 
   * @param currentTime - Timestamp del frame actual
   */
  private loop(currentTime: number): void {
    // Calcular deltaTime en segundos
    let deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    
    // Clamp delta time para evitar saltos grandes (ej. tab switch)
    deltaTime = Math.min(deltaTime, 0.25);
    
    // Accumulator para fixed timestep
    this.accumulator += deltaTime;
    
    // Actualizar lógica en pasos fijos (determinístico)
    while (this.accumulator >= this.fixedDeltaTime) {
      this.update(this.fixedDeltaTime);
      this.accumulator -= this.fixedDeltaTime;
    }
    
    // Renderizar (interpolado si se desea suavizado)
    this.render(currentTime);
    
    // Continuar loop
    requestAnimationFrame(this.loop.bind(this));
  }

  /**
   * Actualización lógica del juego
   * 
   * @param deltaTime - Tiempo fijo del paso (1/60 segundos)
   */
  private update(deltaTime: number): void {
    switch (this.state) {
      case GameState.MENU:
        this.updateMenu(deltaTime);
        break;
        
      case GameState.PLAYING:
        this.updatePlaying(deltaTime);
        break;
        
      case GameState.PAUSED:
        // Sin actualización en pausa
        break;
        
      case GameState.GAME_OVER:
        this.updateGameOver(deltaTime);
        break;
        
      case GameState.LEVEL_TRANSITION:
        this.updateLevelTransition(deltaTime);
        break;
    }
  }

  /**
   * Actualización en estado MENU
   */
  private updateMenu(_deltaTime: number): void {
    const currentDirection = this.inputManager.getCurrentDirection();
    
    // Cualquier input inicia el juego
    if (currentDirection !== Direction.NONE) {
      this.startGame();
    }
  }

  /**
   * Actualización en estado PLAYING
   * Core del gameplay
   */
  private updatePlaying(deltaTime: number): void {
    // Actualizar Pac-Man
    if (this.pacman) {
      this.pacman.update(deltaTime);
      this.pacmanGridPosition = this.pacman.getGridPosition(this.config.tileSize);
    }
    
    // Actualizar fantasmas con información de Pac-Man
    for (const ghost of this.ghosts) {
      if (this.pacmanGridPosition) {
        ghost.updatePacmanPosition(this.pacmanGridPosition);
      }
      ghost.update(deltaTime);
      
      // Verificar colisión con Pac-Man
      if (this.pacman && ghost.collidesWith(this.pacman)) {
        this.handleGhostCollision(ghost);
      }
    }
    
    // Actualizar otras entidades
    for (const entity of this.entities) {
      if (entity !== this.pacman && !this.ghosts.includes(entity as Ghost)) {
        entity.update(deltaTime);
      }
    }
    
    // Limpiar entidades inactivas
    this.entities = this.entities.filter(e => e.isActive);
    this.ghosts = this.ghosts.filter(g => g.isActive);
  }

  /**
   * Maneja colisión entre Pac-Man y fantasma
   */
  private handleGhostCollision(ghost: Ghost): void {
    const ghostState = ghost.getState();
    
    if (ghostState === 'FRIGHTENED') {
      // Fantasma comido: +200 puntos
      this.score += 200;
      console.log('[GameLoop] Ghost eaten! +200 points');
      
      // Desactivar fantasma temporalmente (volverá a casa)
      ghost.isActive = false;
      
      // TODO: Implementar respawn después de delay
    } else {
      // Pac-Man comido: perder vida
      this.handleLifeLost();
    }
  }

  /**
   * Maneja pérdida de vida
   */
  private handleLifeLost(): void {
    this.lives--;
    console.log(`[GameLoop] Life lost! Lives remaining: ${this.lives}`);
    
    if (this.lives <= 0) {
      this.handleGameOver();
    } else {
      // Resetear posiciones pero mantener score
      this.resetPositions();
    }
  }

  /**
   * Resetea posiciones de entidades (después de perder vida)
   */
  private resetPositions(): void {
    // TODO: Implementar reset de posiciones
    console.log('[GameLoop] Resetting positions...');
  }

  /**
   * Maneja Game Over
   */
  private handleGameOver(): void {
    this.state = GameState.GAME_OVER;
    
    // Actualizar high score
    if (this.score > this.highScore) {
      this.highScore = this.score;
      console.log(`[GameLoop] New High Score: ${this.highScore}`);
    }
    
    console.log('[GameLoop] Game Over');
  }

  /**
   * Actualización en estado GAME_OVER
   */
  private updateGameOver(_deltaTime: number): void {
    // Enter para reiniciar
    // TODO: Detectar tecla Enter específicamente
    const currentDirection = this.inputManager.getCurrentDirection();
    if (currentDirection !== Direction.NONE) {
      this.restartGame();
    }
  }

  /**
   * Actualización en transición de nivel
   */
  private updateLevelTransition(_deltaTime: number): void {
    // TODO: Implementar temporizador de transición
    // Después del delay, cargar siguiente nivel
  }

  /**
   * Renderizado del frame
   * 
   * @param currentTime - Timestamp actual para efectos de tiempo
   */
  private render(currentTime: number): void {
    // Limpiar canvas
    this.renderer.clear();
    
    switch (this.state) {
      case GameState.MENU:
        this.renderMenu(currentTime);
        break;
        
      case GameState.PLAYING:
      case GameState.LEVEL_TRANSITION:
        this.renderGame();
        break;
        
      case GameState.PAUSED:
        this.renderGame();
        this.renderer.renderPaused();
        break;
        
      case GameState.GAME_OVER:
        this.renderGame();
        this.renderer.renderGameOver(this.score, currentTime);
        break;
    }
  }

  /**
   * Renderiza el menú principal
   */
  private renderMenu(currentTime: number): void {
    this.renderer.renderMenu(currentTime);
  }

  /**
   * Renderiza el juego activo
   */
  private renderGame(): void {
    // Renderizar entidades
    for (const entity of this.entities) {
      entity.render(this.renderer.getContext());
    }
    
    // Renderizar HUD
    this.renderer.renderHUD(this.score, this.highScore, this.lives, this.level);
  }

  /**
   * Inicia una nueva partida
   */
  private startGame(): void {
    console.log('[GameLoop] Starting new game');
    
    this.state = GameState.PLAYING;
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    
    // TODO: Crear entidades iniciales
    this.createInitialEntities();
  }

  /**
   * Crea entidades iniciales del juego
   */
  private createInitialEntities(): void {
    // Limpiar entidades existentes
    this.entities = [];
    this.ghosts = [];
    
    // Crear fantasmas (posiciones temporales)
    const ghostTypes: Array<'BLINKY' | 'PINKY' | 'INKY' | 'CLYDE'> = 
      ['BLINKY', 'PINKY', 'INKY', 'CLYDE'];
    
    const centerX = this.config.gridWidth * this.config.tileSize / 2;
    const centerY = this.config.gridHeight * this.config.tileSize / 2;
    
    ghostTypes.forEach((type, index) => {
      const ghost = new Ghost(
        `ghost-${type}`,
        type,
        centerX + (index % 2 === 0 ? -40 : 40),
        centerY + (index < 2 ? -40 : 40),
        this.config.tileSize
      );
      
      this.ghosts.push(ghost);
      this.entities.push(ghost);
    });
    
    console.log(`[GameLoop] Created ${this.ghosts.length} ghosts`);
  }

  /**
   * Reinicia el juego después de Game Over
   */
  private restartGame(): void {
    console.log('[GameLoop] Restarting game');
    this.startGame();
  }

  /**
   * Pausa el juego
   */
  public pause(): void {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      console.log('[GameLoop] Paused');
    }
  }

  /**
   * Reanuda el juego desde pausa
   */
  public resume(): void {
    if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      console.log('[GameLoop] Resumed');
    }
  }

  /**
   * Obtiene el estado actual del juego
   */
  public getState(): GameState {
    return this.state;
  }

  /**
   * Obtiene la puntuación actual
   */
  public getScore(): number {
    return this.score;
  }

  /**
   * Limpia recursos y detiene el loop
   */
  public destroy(): void {
    this.inputManager.destroy();
    this.entities = [];
    this.ghosts = [];
    console.log('[GameLoop] Destroyed');
  }

  /**
   * Añade una entidad al juego
   */
  public addEntity(entity: Entity): void {
    this.entities.push(entity);
    
    if (entity instanceof Ghost) {
      this.ghosts.push(entity);
    }
    
    if (entity.type === 'PACMAN') {
      this.pacman = entity;
    }
  }

  /**
   * Remueve una entidad del juego
   */
  public removeEntity(entity: Entity): void {
    const index = this.entities.indexOf(entity);
    if (index !== -1) {
      this.entities.splice(index, 1);
    }
    
    if (entity instanceof Ghost) {
      const ghostIndex = this.ghosts.indexOf(entity);
      if (ghostIndex !== -1) {
        this.ghosts.splice(ghostIndex, 1);
      }
    }
    
    if (entity === this.pacman) {
      this.pacman = null;
    }
  }
}
