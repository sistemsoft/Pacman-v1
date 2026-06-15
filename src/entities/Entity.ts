/**
 * Entity - Clase abstracta base para todas las entidades del juego
 * 
 * Proporciona la implementación común de posición, dirección, bounds
 * y métodos de utilidad para conversión de coordenadas.
 * 
 * Patrón Template Method: Las subclases deben implementar update() y render()
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { IEntity, EntityType, Direction, WorldPosition, GridPosition } from '../types';

export abstract class Entity implements IEntity {
  /**
   * Identificador único generado con timestamp + random
   * Permite tracking preciso en sistemas de colisión y debugging
   */
  public readonly id: string;
  
  /**
   * Tipo de entidad para diferenciación rápida
   */
  public readonly type: EntityType;
  
  /**
   * Posición en el mundo (píxeles)
   * El origen (0,0) está en la esquina superior izquierda del canvas
   */
  public position: WorldPosition;
  
  /**
   * Dirección actual de movimiento
   */
  public direction: Direction;
  
  /**
   * Estado de actividad (false = eliminada/inactiva)
   */
  public isActive: boolean = true;
  
  /**
   * Radio para colisiones circulares (optimización sobre AABB)
   */
  protected collisionRadius: number;
  
  /**
   * Velocidad en píxeles por segundo
   */
  protected speed: number = 0;

  /**
   * Constructor protegido - solo subclases pueden instanciar
   */
  protected constructor(
    id: string,
    type: EntityType,
    x: number,
    y: number,
    collisionRadius: number
  ) {
    this.id = id;
    this.type = type;
    this.position = { x, y };
    this.direction = Direction.NONE;
    this.collisionRadius = collisionRadius;
  }

  /**
   * Método abstracto: Actualización lógica de la entidad
   * Debe ser implementado por cada subclase específica
   * 
   * @param deltaTime - Tiempo transcurrido desde el último frame (segundos)
   */
  public abstract update(deltaTime: number): void;

  /**
   * Método abstracto: Renderizado de la entidad
   * Debe ser implementado por cada subclase específica
   * 
   * @param ctx - Contexto 2D del canvas
   */
  public abstract render(ctx: CanvasRenderingContext2D): void;

  /**
   * Convierte posición mundial a coordenadas de grid
   * Esencial para lógica basada en tiles (colisiones con paredes, IA)
   * 
   * @param tileSize - Tamaño de cada tile en píxeles
   */
  public getGridPosition(tileSize: number): GridPosition {
    // Centrar en el tile considerando el radio de colisión
    const centerX = this.position.x + this.collisionRadius;
    const centerY = this.position.y + this.collisionRadius;
    
    return {
      gridX: Math.floor(centerX / tileSize),
      gridY: Math.floor(centerY / tileSize)
    };
  }

  /**
   * Obtiene los bounds AABB para colisiones
   * Usado por sistemas de detección broad-phase
   */
  public getBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.position.x - this.collisionRadius,
      y: this.position.y - this.collisionRadius,
      width: this.collisionRadius * 2,
      height: this.collisionRadius * 2
    };
  }

  /**
   * Detección de colisión círculo-círculo
   * Más eficiente que AABB para entidades que rotan
   * 
   * @param other - Otra entidad para testear colisión
   */
  public collidesWith(other: Entity): boolean {
    const dx = other.position.x - this.position.x;
    const dy = other.position.y - this.position.y;
    const distanceSquared = dx * dx + dy * dy;
    
    const combinedRadius = this.collisionRadius + other.collisionRadius;
    const combinedRadiusSquared = combinedRadius * combinedRadius;
    
    return distanceSquared < combinedRadiusSquared;
  }

  /**
   * Calcula distancia euclidiana a otro punto
   * Usado por IA de fantasmas para targeting
   * 
   * @param x - Coordenada X objetivo
   * @param y - Coordenada Y objetivo
   */
  public distanceTo(x: number, y: number): number {
    const dx = x - this.position.x;
    const dy = y - this.position.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Calcula distancia Manhattan entre dos posiciones de grid
   * Métrica más apropiada para movimiento en cuadrícula (sin diagonales)
   * 
   * @param pos1 - Primera posición de grid
   * @param pos2 - Segunda posición de grid
   */
  public static manhattanDistance(pos1: GridPosition, pos2: GridPosition): number {
    return Math.abs(pos1.gridX - pos2.gridX) + Math.abs(pos1.gridY - pos2.gridY);
  }

  /**
   * Mueve la entidad en su dirección actual
   * Método helper para evitar duplicación en subclases
   * 
   * @param deltaTime - Tiempo transcurrido (segundos)
   */
  protected move(deltaTime: number): void {
    if (this.direction === Direction.NONE || this.speed <= 0) {
      return;
    }

    // Obtener vector unitario de dirección
    const vectors: Record<Direction, { x: number; y: number }> = {
      [Direction.NONE]: { x: 0, y: 0 },
      [Direction.UP]: { x: 0, y: -1 },
      [Direction.DOWN]: { x: 0, y: 1 },
      [Direction.LEFT]: { x: -1, y: 0 },
      [Direction.RIGHT]: { x: 1, y: 0 }
    };

    const vector = vectors[this.direction];
    const movementAmount = this.speed * deltaTime;

    this.position.x += vector.x * movementAmount;
    this.position.y += vector.y * movementAmount;
  }

  /**
   * Verifica si la entidad está cerca del centro de un tile
   * Crucial para permitir giros solo en intersecciones válidas
   * 
   * @param tileSize - Tamaño del tile
   * @param tolerance - Margen de error en píxeles
   */
  public isNearTileCenter(tileSize: number, tolerance: number = 4): boolean {
    const gridPos = this.getGridPosition(tileSize);
    const tileCenterX = gridPos.gridX * tileSize + tileSize / 2;
    const tileCenterY = gridPos.gridY * tileSize + tileSize / 2;
    
    const centerX = this.position.x + this.collisionRadius;
    const centerY = this.position.y + this.collisionRadius;
    
    const dx = Math.abs(centerX - tileCenterX);
    const dy = Math.abs(centerY - tileCenterY);
    
    return dx < tolerance && dy < tolerance;
  }

  /**
   * Snapea la posición al centro del tile actual
   * Usado para corregir drift acumulado por floating point
   * 
   * @param tileSize - Tamaño del tile
   */
  public snapToTileCenter(tileSize: number): void {
    const gridPos = this.getGridPosition(tileSize);
    this.position.x = gridPos.gridX * tileSize + tileSize / 2 - this.collisionRadius;
    this.position.y = gridPos.gridY * tileSize + tileSize / 2 - this.collisionRadius;
  }
}
