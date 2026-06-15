/**
 * Pac-Man Clone - Arquitectura Base TypeScript
 * 
 * Punto de entrada principal que exporta todos los módulos del sistema.
 * Este archivo facilita imports limpios en el resto de la aplicación.
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

// Tipos centrales
export {
  GameState,
  Direction,
  DirectionVectors,
  GhostState,
  EntityType,
  GhostType,
  GhostConfig,
  GameConfig,
  WorldPosition,
  GridPosition,
  CollisionResult,
  IEntity,
  Entity as EntityInterface
} from './types';

// Core del motor
export { InputManager } from './core/InputManager';
export { Renderer, RenderConfig } from './core/Renderer';
export { GameLoop } from './core/GameLoop';

// Entidades
export { Entity } from './entities/Entity';
export { Ghost } from './entities/Ghost';
