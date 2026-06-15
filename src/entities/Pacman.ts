/**
 * Pacman - Clase principal del personaje jugable
 * 
 * Implementa:
 * - Movimiento basado en grid con buffering de inputs
 * - Detección de colisiones con paredes del maze
 * - Sistema de animación de boca (waka-waka)
 * - Consumo de pellets y power pellets
 * - Warp tunnel (teletransporte por los lados del maze)
 * 
 * Patrón: Herencia de Entity con lógica específica de jugador
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { Entity } from './Entity';
import { 
  Direction, 
  DirectionVectors, 
  GridPosition,
  EntityType 
} from '../types';
import { Maze } from '../maze/Maze';

/**
 * Configuración específica de Pac-Man
 */
export interface PacmanConfig {
  startX: number;
  startY: number;
  speed: number; // píxeles por segundo
  mouthOpenSpeed: number; // velocidad de apertura de boca (radianes/segundo)
  maxMouthAngle: number; // ángulo máximo de apertura (radianes)
}

/**
 * Resultado de consumo de pellet
 */
export interface PelletConsumption {
  consumed: boolean;
  isPowerPellet: boolean;
  points: number;
  position: GridPosition;
}

export class Pacman extends Entity {
  /**
   * Dirección deseada (buffer de input)
   * Permite al jugador "pre-ordenar" un giro antes de llegar a la intersección
   */
  private nextDirection: Direction = Direction.NONE;
  
  /**
   * Ángulo actual de la boca para animación
   * 0 = cerrada, maxMouthAngle = completamente abierta
   */
  private mouthAngle: number = 0;
  
  /**
   * Dirección de animación de la boca
   * true = abriendo, false = cerrando
   */
  private mouthOpening: boolean = true;
  
  /**
   * Velocidad de apertura/cierre de boca (rad/s)
   */
  private readonly mouthOpenSpeed: number;
  
  /**
   * Ángulo máximo de apertura (rad)
   */
  private readonly maxMouthAngle: number;
  
  /**
   * Referencia al maze para colisiones
   * Inyectada externamente para evitar acoplamiento fuerte
   */
  private maze: Maze | null = null;
  
  /**
   * Puntuación acumulada
   */
  private score: number = 0;
  
  /**
   * Número de vidas restantes
   */
  private lives: number = 3;
  
  /**
   * Contador de pellets consumidos en el nivel actual
   */
  private pelletsEaten: number = 0;
  
  /**
   * Callback opcional para eventos de consumo
   */
  private onPelletConsumed?: (result: PelletConsumption) => void;
  
  /**
   * Callback opcional para evento de muerte
   */
  private onDeath?: () => void;

  /**
   * Constructor de Pac-Man
   * 
   * @param config - Configuración inicial
   */
  constructor(config: PacmanConfig) {
    super(
      'pacman_' + Date.now(),
      'PACMAN' as EntityType,
      config.startX,
      config.startY,
      config.speed / 2 // Radio = mitad de la velocidad para proporciones visuales
    );
    
    this.speed = config.speed;
    this.mouthOpenSpeed = config.mouthOpenSpeed;
    this.maxMouthAngle = config.maxMouthAngle;
    this.direction = Direction.NONE;
    this.nextDirection = Direction.NONE;
  }

  /**
   * Establece la referencia al maze para colisiones
   * Método setter para permitir re-inicialización de niveles
   * 
   * @param maze - Instancia del maze actual
   */
  public setMaze(maze: Maze): void {
    this.maze = maze;
  }

  /**
   * Establece callback para evento de consumo de pellet
   * Patrón Observer para desacoplar lógica de UI/puntuación
   * 
   * @param callback - Función a llamar cuando se consume un pellet
   */
  public setOnPelletConsumed(callback: (result: PelletConsumption) => void): void {
    this.onPelletConsumed = callback;
  }

  /**
   * Establece callback para evento de muerte
   * 
   * @param callback - Función a llamar cuando Pac-Man muere
   */
  public setOnDeath(callback: () => void): void {
    this.onDeath = callback;
  }

  /**
   * Procesa input del jugador
   * Almacena la dirección deseada en buffer para ejecución diferida
   * 
   * @param direction - Dirección deseada desde InputManager
   */
  public setNextDirection(direction: Direction): void {
    // Prevenir reversa inmediata (no puede ir en dirección opuesta directamente)
    if (this.isOppositeDirection(direction, this.direction)) {
      return;
    }
    
    this.nextDirection = direction;
  }

  /**
   * Actualización lógica del estado de Pac-Man
   * Implementa:
   * - Procesamiento de input bufferizado
   * - Detección de colisiones con paredes
   * - Animación de boca
   * - Warp tunnel
   * - Consumo de pellets
   * 
   * @param deltaTime - Tiempo transcurrido (segundos)
   */
  public override update(deltaTime: number): void {
    if (!this.isActive) {
      return;
    }

    // 1. Intentar cambiar a la dirección bufferizada si estamos cerca del centro del tile
    this.tryChangeDirection();

    // 2. Verificar colisión con paredes antes de mover
    if (!this.canMoveInDirection(this.direction)) {
      // Detenerse si hay pared enfrente
      this.direction = Direction.NONE;
      
      // Intentar mover en la dirección bufferizada si es válida
      if (this.nextDirection !== Direction.NONE && 
          this.canMoveInDirection(this.nextDirection)) {
        this.direction = this.nextDirection;
        this.nextDirection = Direction.NONE;
      }
    }

    // 3. Mover si hay dirección válida
    if (this.direction !== Direction.NONE) {
      this.move(deltaTime);
      
      // 4. Verificar warp tunnel (teletransporte por los bordes)
      this.checkWarpTunnel();
      
      // 5. Consumir pellets en la posición actual
      this.consumePellets();
    }

    // 6. Actualizar animación de boca
    this.updateMouthAnimation(deltaTime);
  }

  /**
   * Renderizado de Pac-Man en el canvas
   * Dibuja:
   * - Cuerpo amarillo circular
   * - Boca animada con forma de cuña
   * - Ojo (direccional)
   * 
   * @param ctx - Contexto 2D del canvas
   */
  public override render(ctx: CanvasRenderingContext2D): void {
    if (!this.isActive) {
      return;
    }

    const centerX = this.position.x + this.collisionRadius;
    const centerY = this.position.y + this.collisionRadius;
    const radius = this.collisionRadius;

    ctx.save();

    // Rotar el contexto según la dirección de movimiento
    let rotation = 0;
    switch (this.direction) {
      case Direction.RIGHT:
        rotation = 0;
        break;
      case Direction.DOWN:
        rotation = Math.PI / 2;
        break;
      case Direction.LEFT:
        rotation = Math.PI;
        break;
      case Direction.UP:
        rotation = -Math.PI / 2;
        break;
    }

    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);

    // Dibujar cuerpo de Pac-Man (círculo con boca recortada)
    ctx.beginPath();
    ctx.arc(0, 0, radius, this.mouthAngle, Math.PI * 2 - this.mouthAngle);
    ctx.lineTo(0, 0);
    ctx.closePath();
    
    // Color amarillo clásico
    ctx.fillStyle = '#FFFF00';
    ctx.fill();
    
    // Borde sutil para definición
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dibujar ojo (siempre en la parte superior relativa a la dirección)
    ctx.beginPath();
    ctx.arc(radius * 0.6, -radius * 0.4, radius * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();

    ctx.restore();
  }

  /**
   * Reinicia Pac-Man a su posición inicial
   * Usado después de perder una vida o al comenzar nivel
   * 
   * @param startX - Posición X inicial
   * @param startY - Posición Y inicial
   */
  public reset(startX: number, startY: number): void {
    this.position = { x: startX, y: startY };
    this.direction = Direction.NONE;
    this.nextDirection = Direction.NONE;
    this.mouthAngle = 0;
    this.isActive = true;
  }

  /**
   * Obtiene la puntuación actual
   */
  public getScore(): number {
    return this.score;
  }

  /**
   * Obtiene las vidas restantes
   */
  public getLives(): number {
    return this.lives;
  }

  /**
   * Decrementa una vida y verifica game over
   * 
   * @returns true si aún tiene vidas, false si es game over
   */
  public loseLife(): boolean {
    this.lives--;
    
    if (this.lives <= 0) {
      this.isActive = false;
      
      if (this.onDeath) {
        this.onDeath();
      }
      
      return false;
    }
    
    return true;
  }

  /**
   * Añade puntos por pellet consumido
   * 
   * @param points - Puntos a añadir
   */
  private addScore(points: number): void {
    this.score += points;
  }

  /**
   * Verifica si dos direcciones son opuestas
   * Previene giros de 180° inmediatos (mecánica clásica de Pac-Man)
   * 
   * @param dir1 - Primera dirección
   * @param dir2 - Segunda dirección
   */
  private isOppositeDirection(dir1: Direction, dir2: Direction): boolean {
    if (dir1 === Direction.NONE || dir2 === Direction.NONE) {
      return false;
    }
    
    return (
      (dir1 === Direction.UP && dir2 === Direction.DOWN) ||
      (dir1 === Direction.DOWN && dir2 === Direction.UP) ||
      (dir1 === Direction.LEFT && dir2 === Direction.RIGHT) ||
      (dir1 === Direction.RIGHT && dir2 === Direction.LEFT)
    );
  }

  /**
   * Intenta cambiar a la dirección bufferizada
   * Solo permite el cambio si estamos cerca del centro del tile
   * y la nueva dirección es válida (sin pared)
   */
  private tryChangeDirection(): void {
    if (this.nextDirection === Direction.NONE) {
      return;
    }

    // Solo permitir cambio de dirección cerca del centro del tile
    // Esto asegura que los giros ocurran solo en intersecciones válidas
    if (!this.isNearTileCenter(this.getTileSize())) {
      return;
    }

    // Verificar si la dirección deseada es válida
    if (this.canMoveInDirection(this.nextDirection)) {
      // Snapear al centro del tile para giro limpio
      this.snapToTileCenter(this.getTileSize());
      
      this.direction = this.nextDirection;
      this.nextDirection = Direction.NONE;
    }
  }

  /**
   * Verifica si Pac-Man puede moverse en una dirección dada
   * Usa el maze para detectar paredes en la próxima posición
   * 
   * @param direction - Dirección a verificar
   * @returns true si el movimiento es válido, false si hay pared
   */
  private canMoveInDirection(direction: Direction): boolean {
    if (direction === Direction.NONE || !this.maze) {
      return false;
    }

    const vectors = DirectionVectors[direction];
    if (vectors.x === 0 && vectors.y === 0) {
      return false;
    }

    // Calcular posición futura ligeramente adelantada para previsión de colisión
    const lookahead = this.collisionRadius + 2; // Margen de seguridad
    const futureX = this.position.x + vectors.x * lookahead;
    const futureY = this.position.y + vectors.y * lookahead;

    // Obtener tiles adyacentes que podrían causar colisión
    const tileSize = this.getTileSize();
    
    // Verificar múltiples puntos alrededor de Pac-Man para colisión precisa
    const checkPoints = [
      { x: futureX, y: futureY }, // Centro
      { x: futureX + this.collisionRadius * 0.8, y: futureY }, // Derecha
      { x: futureX - this.collisionRadius * 0.8, y: futureY }, // Izquierda
      { x: futureX, y: futureY + this.collisionRadius * 0.8 }, // Abajo
      { x: futureX, y: futureY - this.collisionRadius * 0.8 }  // Arriba
    ];

    for (const point of checkPoints) {
      const tileX = Math.floor(point.x / tileSize);
      const tileY = Math.floor(point.y / tileSize);
      
      if (this.maze.isWall(tileX, tileY)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Verifica y ejecuta warp tunnel (teletransporte por los bordes del maze)
   * Implementación clásica: salir por un lado = entrar por el otro
   */
  private checkWarpTunnel(): void {
    if (!this.maze) {
      return;
    }

    const gridSize = this.maze.getSize();
    const tileSize = this.getTileSize();
    const canvasWidth = gridSize.gridWidth * tileSize;

    // Warp izquierdo -> derecho
    if (this.position.x + this.collisionRadius < -tileSize / 2) {
      this.position.x = canvasWidth + tileSize / 2;
    }
    // Warp derecho -> izquierdo
    else if (this.position.x - this.collisionRadius > canvasWidth + tileSize / 2) {
      this.position.x = -tileSize / 2;
    }
  }

  /**
   * Detecta y consume pellets en la posición actual
   * Notifica al sistema de juego mediante callback
   */
  private consumePellets(): void {
    if (!this.maze || !this.onPelletConsumed) {
      return;
    }

    const gridPos = this.getGridPosition(this.getTileSize());
    const result = this.maze.consumePellet(gridPos.gridX, gridPos.gridY);

    if (result.consumed) {
      this.pelletsEaten++;
      this.addScore(result.points);
      
      // Notificar al sistema
      this.onPelletConsumed(result);
    }
  }

  /**
   * Actualiza la animación de la boca (waka-waka)
   * Función sinusoidal suave para apertura/cierre cíclico
   * 
   * @param deltaTime - Tiempo transcurrido (segundos)
   */
  private updateMouthAnimation(deltaTime: number): void {
    if (this.direction === Direction.NONE) {
      // Si está quieto, mantener boca semi-abierta
      const targetAngle = this.maxMouthAngle * 0.3;
      this.mouthAngle += (targetAngle - this.mouthAngle) * 5 * deltaTime;
      return;
    }

    // Animación sinusoidal de apertura/cierre
    if (this.mouthOpening) {
      this.mouthAngle += this.mouthOpenSpeed * deltaTime;
      
      if (this.mouthAngle >= this.maxMouthAngle) {
        this.mouthAngle = this.maxMouthAngle;
        this.mouthOpening = false;
      }
    } else {
      this.mouthAngle -= this.mouthOpenSpeed * deltaTime;
      
      if (this.mouthAngle <= 0) {
        this.mouthAngle = 0;
        this.mouthOpening = true;
      }
    }
  }

  /**
   * Obtiene el tamaño del tile del maze
   * Helper para acceder consistentemente al tile size
   * 
   * @returns Tamaño del tile en píxeles
   */
  private getTileSize(): number {
    return this.maze ? this.maze.getTileSize() : 24; // Valor por defecto
  }

  /**
   * Obtiene el número de pellets consumidos en el nivel actual
   */
  public getPelletsEaten(): number {
    return this.pelletsEaten;
  }

  /**
   * Reinicia el contador de pellets (para nuevo nivel)
   */
  public resetPelletsEaten(): void {
    this.pelletsEaten = 0;
  }
}
