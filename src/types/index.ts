/**
 * Tipos centrales del sistema de juego
 * Definiciones estrictas para garantizar type-safety en toda la arquitectura
 */

/**
 * Estados posibles del juego
 * Usado por GameLoop para controlar el flujo principal
 */
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_TRANSITION = 'LEVEL_TRANSITION'
}

/**
 * Direcciones de movimiento en la cuadrícula
 * Los valores numéricos facilitan cálculos de vectores
 */
export enum Direction {
  NONE = 0,
  UP = 1,
  DOWN = 2,
  LEFT = 3,
  RIGHT = 4
}

/**
 * Vectores unitarios asociados a cada dirección
 * Permite calcular movimiento sin condicionales repetidos
 */
export const DirectionVectors: Record<Direction, { x: number; y: number }> = {
  [Direction.NONE]: { x: 0, y: 0 },
  [Direction.UP]: { x: 0, y: -1 },
  [Direction.DOWN]: { x: 0, y: 1 },
  [Direction.LEFT]: { x: -1, y: 0 },
  [Direction.RIGHT]: { x: 1, y: 0 }
};

/**
 * Estados de IA para los fantasmas
 * Implementa los 3 comportamientos clásicos de Pac-Man
 */
export enum GhostState {
  CHASE = 'CHASE',       // Persecución activa de Pac-Man
  SCATTER = 'SCATTER',   // Patrullaje de esquinas asignadas
  FRIGHTENED = 'FRIGHTENED' // Movimiento aleatorio vulnerable
}

/**
 * Tipos de entidades en el juego
 * Para diferenciación rápida en colisiones y renderizado
 */
export type EntityType = 'PACMAN' | 'GHOST' | 'PELLET' | 'POWER_PELLET';

/**
 * Colores específicos para cada fantasma (identidad clásica)
 */
export type GhostType = 'BLINKY' | 'PINKY' | 'INKY' | 'CLYDE';

export interface GhostConfig {
  type: GhostType;
  color: string;
  scatterTarget: { gridX: number; gridY: number }; // Esquina objetivo en modo SCATTER
}

/**
 * Configuración global del juego
 * Centraliza constantes para fácil ajuste y balanceo
 */
export interface GameConfig {
  tileSize: number;
  gridWidth: number;
  gridHeight: number;
  pacmanSpeed: number; // tiles por segundo
  ghostSpeed: number;
  frightenedGhostSpeed: number;
  frightenedDuration: number; // ms
  scatterInterval: number; // ms entre ciclos SCATTER
  chaseInterval: number; // ms entre ciclos CHASE
}

/**
 * Coordenadas en el espacio del mundo (píxeles)
 */
export interface WorldPosition {
  x: number;
  y: number;
}

/**
 * Coordenadas en la cuadrícula lógica (tiles)
 */
export interface GridPosition {
  gridX: number;
  gridY: number;
}

/**
 * Resultado de detección de colisión
 */
export interface CollisionResult {
  collided: boolean;
  entity?: Entity;
  normal?: Direction;
}

/**
 * Contrato base para todas las entidades del juego
 * Garantiza que todo objeto dibujable/actualizable tenga interfaz consistente
 */
export interface IEntity {
  readonly id: string;
  readonly type: EntityType;
  
  // Posición y estado
  position: WorldPosition;
  direction: Direction;
  isActive: boolean;
  
  // Ciclo de vida
  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  
  // Conversión de coordenadas
  getGridPosition(tileSize: number): GridPosition;
  
  // Colisiones
  getBounds(): { x: number; y: number; width: number; height: number };
  collidesWith(other: IEntity): boolean;
}

// Clase base abstracta (referencia forward para tipos)
// La implementación concreta está en entities/Entity.ts
export declare class Entity implements IEntity {
  readonly id: string;
  readonly type: EntityType;
  position: WorldPosition;
  direction: Direction;
  isActive: boolean;
  
  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  getGridPosition(tileSize: number): GridPosition;
  getBounds(): { x: number; y: number; width: number; height: number };
  collidesWith(other: IEntity): boolean;
}
