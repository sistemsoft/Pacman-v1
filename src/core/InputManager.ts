/**
 * InputManager - Sistema de captura y gestión de entrada del usuario
 * 
 * Responsabilidad única: Capturar eventos de teclado y exponer el estado de input
 * de forma desacoplada del resto del sistema. Implementa el patrón Observer para
 * notificar cambios de dirección.
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { Direction } from '../types';

/**
 * Callback para notificaciones de cambio de dirección
 */
export type DirectionChangeCallback = (newDirection: Direction) => void;

export class InputManager {
  private currentDirection: Direction = Direction.NONE;
  private nextDirection: Direction = Direction.NONE;
  private listeners: Set<DirectionChangeCallback> = new Set();
  
  // Mapeo WASD + Flechas a Direcciones
  private readonly keyMap: Record<string, Direction> = {
    // Flechas
    'ArrowUp': Direction.UP,
    'ArrowDown': Direction.DOWN,
    'ArrowLeft': Direction.LEFT,
    'ArrowRight': Direction.RIGHT,
    // WASD
    'KeyW': Direction.UP,
    'KeyS': Direction.DOWN,
    'KeyA': Direction.LEFT,
    'KeyD': Direction.RIGHT,
    // Teclas numéricas (pad numérico también)
    'Numpad8': Direction.UP,
    'Numpad2': Direction.DOWN,
    'Numpad4': Direction.LEFT,
    'Numpad6': Direction.RIGHT
  };

  constructor() {
    this.bindEvents();
  }

  /**
   * Vincula los event listeners al documento
   * Usamos bind para mantener el contexto correcto de 'this'
   */
  private bindEvents(): void {
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  /**
   * Maneja eventos de presión de tecla
   * Implementa buffering de input para movimiento más fluido
   */
  private handleKeyDown(event: KeyboardEvent): void {
    const mappedDirection = this.keyMap[event.code];
    
    if (mappedDirection !== undefined) {
      event.preventDefault(); // Prevenir scroll con flechas
      
      // Buffer de input: guardamos la próxima dirección
      // Esto permite "queue" de movimientos para mejor feel
      this.nextDirection = mappedDirection;
      
      // Validar que no sea dirección opuesta a la actual
      if (!this.isOppositeDirection(this.currentDirection, mappedDirection)) {
        this.currentDirection = mappedDirection;
        this.notifyListeners();
      }
    }
  }

  /**
   * Maneja eventos de liberación de tecla
   */
  private handleKeyUp(event: KeyboardEvent): void {
    const mappedDirection = this.keyMap[event.code];
    
    if (mappedDirection === this.currentDirection) {
      // Solo resetear si soltamos la tecla activa
      // Nota: En Pac-Man clásico, el movimiento es continuo hasta cambiar
      // Esta lógica puede ajustarse según el feel deseado
    }
  }

  /**
   * Verifica si dos direcciones son opuestas
   * Pac-Man no puede girar 180° instantáneamente
   */
  private isOppositeDirection(dir1: Direction, dir2: Direction): boolean {
    if (dir1 === Direction.NONE || dir2 === Direction.NONE) return false;
    if (dir1 === dir2) return false;
    
    return (
      (dir1 === Direction.UP && dir2 === Direction.DOWN) ||
      (dir1 === Direction.DOWN && dir2 === Direction.UP) ||
      (dir1 === Direction.LEFT && dir2 === Direction.RIGHT) ||
      (dir1 === Direction.RIGHT && dir2 === Direction.LEFT)
    );
  }

  /**
   * Notifica a todos los listeners del cambio de dirección
   */
  private notifyListeners(): void {
    this.listeners.forEach(callback => callback(this.currentDirection));
  }

  /**
   * Obtiene la dirección actual de input
   */
  public getCurrentDirection(): Direction {
    return this.currentDirection;
  }

  /**
   * Obtiene la dirección en buffer (próximo movimiento queued)
   */
  public getNextDirection(): Direction {
    return this.nextDirection;
  }

  /**
   * Establece la dirección actual (usado por entidades IA)
   */
  public setDirection(direction: Direction): void {
    this.currentDirection = direction;
    this.nextDirection = direction;
  }

  /**
   * Consume el buffer de input (llamar después de aplicar movimiento)
   */
  public consumeNextDirection(): void {
    if (this.nextDirection !== this.currentDirection) {
      this.currentDirection = this.nextDirection;
      this.notifyListeners();
    }
  }

  /**
   * Suscribe un callback para cambios de dirección
   * Patrón Observer para desacoplar input de lógica de juego
   */
  public subscribe(callback: DirectionChangeCallback): () => void {
    this.listeners.add(callback);
    
    // Retornar función de cleanup para desuscripción
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Resetea el estado del input (para game over o pause)
   */
  public reset(): void {
    this.currentDirection = Direction.NONE;
    this.nextDirection = Direction.NONE;
  }

  /**
   * Limpia recursos y remove event listeners
   */
  public destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    this.listeners.clear();
  }
}
