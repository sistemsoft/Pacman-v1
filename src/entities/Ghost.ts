/**
 * Ghost - Entidad de fantasma con IA basada en Máquina de Estados
 * 
 * Implementa los 3 estados clásicos de Pac-Man:
 * - CHASE: Persecución activa usando distancia Manhattan
 * - SCATTER: Patrullaje de esquina asignada
 * - FRIGHTENED: Movimiento aleatorio vulnerable
 * 
 * Arquitectura: State Pattern para transiciones limpias entre comportamientos
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { Entity } from './Entity';
import { 
  GhostState, 
  Direction, 
  GridPosition, 
  GhostConfig, 
  GhostType 
} from '../types';

/**
 * Configuración específica por tipo de fantasma
 * Define comportamientos únicos para cada identidad clásica
 */
const GHOST_CONFIGS: Record<GhostType, GhostConfig> = {
  BLINKY: {
    type: 'BLINKY',
    color: '#FF0000', // Rojo
    scatterTarget: { gridX: 25, gridY: -3 } // Esquina superior derecha
  },
  PINKY: {
    type: 'PINKY',
    color: '#FFB8FF', // Rosa
    scatterTarget: { gridX: 2, gridY: -3 } // Esquina superior izquierda
  },
  INKY: {
    type: 'INKY',
    color: '#00FFFF', // Cyan
    scatterTarget: { gridX: 27, gridY: 31 } // Esquina inferior derecha
  },
  CLYDE: {
    type: 'CLYDE',
    color: '#FFB852', // Naranja
    scatterTarget: { gridX: 0, gridY: 31 } // Esquina inferior izquierda
  }
};

export class Ghost extends Entity {
  /**
   * Estado actual de la máquina de estados de IA
   */
  private currentState: GhostState = GhostState.SCATTER;
  
  /**
   * Temporizador para transiciones de estado (ms)
   */
  private stateTimer: number = 0;
  
  /**
   * Duración del estado actual (ms)
   */
  private stateDuration: number = 0;
  
  /**
   * Tipo específico de fantasma (identidad única)
   */
  public readonly ghostType: GhostType;
  
  /**
   * Color del fantasma
   */
  public readonly color: string;
  
  /**
   * Esquina objetivo para modo SCATTER
   */
  public readonly scatterTarget: GridPosition;
  
  /**
   * Referencia a posición de Pac-Man para modo CHASE
   * Se actualiza externamente cada frame
   */
  private pacmanPosition: GridPosition | null = null;
  
  /**
   * Velocidad base vs velocidad asustada
   */
  private baseSpeed: number;
  private frightenedSpeed: number;
  
  /**
   * Dirección anterior para evitar reversa inmediata
   */
  private lastDirection: Direction = Direction.NONE;

  /**
   * Constructor de Ghost
   * 
   * @param id - Identificador único
   * @param ghostType - Tipo de fantasma (determina comportamiento)
   * @param x - Posición X inicial
   * @param y - Posición Y inicial
   * @param tileSize - Tamaño de tile para calcular radio
   */
  constructor(
    id: string,
    ghostType: GhostType,
    x: number,
    y: number,
    tileSize: number
  ) {
    super(id, 'GHOST' as const, x, y, tileSize * 0.4);
    
    this.ghostType = ghostType;
    const config = GHOST_CONFIGS[ghostType];
    this.color = config.color;
    this.scatterTarget = config.scatterTarget;
    
    // Velocidades configurables
    this.baseSpeed = tileSize * 0.9; // 0.9 tiles/segundo
    this.frightenedSpeed = tileSize * 0.5; // Más lento cuando asustado
    this.speed = this.baseSpeed;
    
    // Estado inicial: SCATTER
    this.currentState = GhostState.SCATTER;
    this.stateDuration = 7000; // 7 segundos iniciales de SCATTER
    this.stateTimer = this.stateDuration;
  }

  /**
   * Actualiza el estado de la IA y mueve el fantasma
   * 
   * @param deltaTime - Tiempo desde el último frame (segundos)
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;
    
    // Actualizar temporizador de estado
    this.stateTimer -= deltaTime * 1000;
    
    // Verificar transición de estado
    if (this.stateTimer <= 0) {
      this.transitionToNextState();
    }
    
    // Actualizar dirección según IA
    this.updateAI();
    
    // Mover fantasma
    this.move(deltaTime);
    
    // Guardar dirección para próxima decisión
    if (this.direction !== Direction.NONE) {
      this.lastDirection = this.direction;
    }
  }

  /**
   * Renderiza el fantasma en el canvas
   * Incluye efecto visual para estado FRIGHTENED
   * 
   * @param ctx - Contexto 2D del canvas
   */
  public render(ctx: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    const { x, y } = this.position;
    const radius = this.collisionRadius;
    
    ctx.save();
    
    // Color según estado
    if (this.currentState === GhostState.FRIGHTENED) {
      // Parpadeo cuando está por terminar el efecto
      const flashThreshold = 2000; // Últimos 2 segundos
      const timeLeft = this.stateTimer;
      
      if (timeLeft < flashThreshold && Math.floor(timeLeft / 200) % 2 === 0) {
        ctx.fillStyle = '#FFFFFF'; // Blanco parpadeante
      } else {
        ctx.fillStyle = '#0000FF'; // Azul asustado
      }
    } else {
      ctx.fillStyle = this.color;
    }
    
    // Dibujar cuerpo del fantasma (círculo superior + rectángulo inferior)
    ctx.beginPath();
    ctx.arc(x, y - radius * 0.2, radius, Math.PI, 0);
    ctx.lineTo(x + radius, y + radius);
    
    // Ondulación inferior (efecto clásico)
    const waveCount = 3;
    const waveWidth = (radius * 2) / waveCount;
    for (let i = 0; i < waveCount; i++) {
      const waveX = x + radius - (i + 1) * waveWidth;
      const waveY = y + radius + (i % 2 === 0 ? radius * 0.3 : 0);
      ctx.lineTo(waveX, waveY);
    }
    
    ctx.closePath();
    ctx.fill();
    
    // Ojos
    ctx.fillStyle = '#FFFFFF';
    const eyeOffsetX = radius * 0.4;
    const eyeOffsetY = radius * 0.2;
    const eyeRadius = radius * 0.35;
    
    // Ojo izquierdo
    ctx.beginPath();
    ctx.arc(x - eyeOffsetX, y - eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Ojo derecho
    ctx.beginPath();
    ctx.arc(x + eyeOffsetX, y - eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Pupilas (dirección de mirada)
    ctx.fillStyle = '#0000FF';
    const pupilOffset = radius * 0.2;
    const vectors = {
      [Direction.UP]: { x: 0, y: -pupilOffset },
      [Direction.DOWN]: { x: 0, y: pupilOffset },
      [Direction.LEFT]: { x: -pupilOffset, y: 0 },
      [Direction.RIGHT]: { x: pupilOffset, y: 0 },
      [Direction.NONE]: { x: 0, y: 0 }
    };
    
    const vector = vectors[this.direction] || vectors[Direction.NONE];
    const pupilRadius = eyeRadius * 0.5;
    
    // Pupila izquierda
    ctx.beginPath();
    ctx.arc(x - eyeOffsetX + vector.x, y - eyeOffsetY + vector.y, pupilRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Pupila derecha
    ctx.beginPath();
    ctx.arc(x + eyeOffsetX + vector.x, y - eyeOffsetY + vector.y, pupilRadius, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  }

  /**
   * Máquina de estados de IA
   * Determina la dirección óptima según el estado actual
   */
  private updateAI(): void {
    // Solo cambiar dirección en centros de tile (movimiento grid-based)
    // Esto asegura que los giros sean precisos y alineados
    const tileSize = this.collisionRadius / 0.4; // Recuperar tileSize del radio
    
    if (!this.isNearTileCenter(tileSize, 2)) {
      return; // Continuar movimiento actual hasta llegar al centro
    }
    
    // Obtener posiciones de grid
    const currentGridPos = this.getGridPosition(tileSize);
    
    // Direcciones válidas (excluyendo reversa y paredes)
    const validDirections = this.getValidDirections(currentGridPos);
    
    if (validDirections.length === 0) {
      return; // Sin movimientos válidos (no debería ocurrir en maze válido)
    }
    
    let targetGridPos: GridPosition;
    
    switch (this.currentState) {
      case GhostState.CHASE:
        targetGridPos = this.getChaseTarget(currentGridPos);
        this.direction = this.getDirectionTowards(targetGridPos, currentGridPos, validDirections);
        break;
        
      case GhostState.SCATTER:
        targetGridPos = this.scatterTarget;
        this.direction = this.getDirectionTowards(targetGridPos, currentGridPos, validDirections);
        break;
        
      case GhostState.FRIGHTENED:
        // Movimiento aleatorio pero evitando reversa inmediata
        this.direction = this.getRandomDirection(validDirections);
        break;
    }
  }

  /**
   * Obtiene el objetivo de persecución según el tipo de fantasma
   * Cada fantasma tiene una estrategia única de targeting
   * 
   * @param currentGridPos - Posición actual del fantasma
   */
  private getChaseTarget(currentGridPos: GridPosition): GridPosition {
    if (!this.pacmanPosition) {
      return currentGridPos; // Sin objetivo, mantener posición
    }
    
    switch (this.ghostType) {
      case 'BLINKY':
        // Blinky: Persigue directamente a Pac-Man
        return { ...this.pacmanPosition };
        
      case 'PINKY':
        // Pinky: Apunta 4 tiles delante de Pac-Man (emboscada)
        // Nota: Simplificado, normalmente requiere dirección de Pac-Man
        return {
          gridX: this.pacmanPosition.gridX,
          gridY: this.pacmanPosition.gridY - 4
        };
        
      case 'INKY':
        // Inky: Usa coordenadas relativas a Blinky (ataque coordinado)
        // Simplificado: apunta 2 tiles delante de Pac-Man
        return {
          gridX: this.pacmanPosition.gridX * 2,
          gridY: this.pacmanPosition.gridY * 2
        };
        
      case 'CLYDE':
        // Clyde: Persigue directamente, pero se dispersa si está cerca
        const distance = Entity.manhattanDistance(currentGridPos, this.pacmanPosition);
        if (distance < 8) {
          return this.scatterTarget; // Muy cerca, dispersar
        }
        return { ...this.pacmanPosition };
        
      default:
        return { ...this.pacmanPosition };
    }
  }

  /**
   * Calcula la mejor dirección hacia un objetivo
   * Usa distancia Manhattan para eficiencia en grid
   * 
   * @param target - Posición objetivo en grid
   * @param current - Posición actual en grid
   * @param validDirs - Direcciones válidas disponibles
   */
  private getDirectionTowards(
    target: GridPosition,
    current: GridPosition,
    validDirs: Direction[]
  ): Direction {
    let bestDirection: Direction = Direction.NONE;
    let bestDistance: number = Infinity;
    
    for (const dir of validDirs) {
      // Calcular posición resultante
      const nextPos = this.getNextGridPosition(current, dir);
      
      // Distancia Manhattan al objetivo
      const distance = Entity.manhattanDistance(nextPos, target);
      
      // Elegir dirección que minimiza distancia
      if (distance < bestDistance) {
        bestDistance = distance;
        bestDirection = dir;
      }
    }
    
    return bestDirection !== Direction.NONE ? bestDirection : (validDirs[0] ?? Direction.NONE);
  }

  /**
   * Obtiene dirección aleatoria válida (para modo FRIGHTENED)
   * Evita la reversa inmediata para movimiento más natural
   * 
   * @param validDirs - Direcciones válidas disponibles
   */
  private getRandomDirection(validDirs: Direction[]): Direction {
    // Filtrar dirección opuesta a la actual si hay alternativas
    const oppositeDir = this.getOppositeDirection(this.lastDirection);
    const preferredDirs = validDirs.filter(d => d !== oppositeDir);
    
    const choices = preferredDirs.length > 0 ? preferredDirs : validDirs;
    const randomIndex = Math.floor(Math.random() * choices.length);
    
    return choices[randomIndex] ?? Direction.NONE;
  }

  /**
   * Obtiene direcciones válidas desde una posición de grid
   * Excluye reversa inmediata y paredes (simulado)
   * 
   * @param gridPos - Posición actual en grid
   */
  private getValidDirections(gridPos: GridPosition): Direction[] {
    const validDirs: Direction[] = [];
    const oppositeDir = this.getOppositeDirection(this.lastDirection);
    
    // Direcciones cardinales posibles
    const allDirs = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
    
    for (const dir of allDirs) {
      // Excluir reversa inmediata (los fantasmas no pueden girar 180°)
      if (dir === oppositeDir && this.lastDirection !== Direction.NONE) {
        continue;
      }
      
      // Simular verificación de pared (en implementación real, consultar Maze)
      const nextPos = this.getNextGridPosition(gridPos, dir);
      if (this.isValidTile(nextPos)) {
        validDirs.push(dir);
      }
    }
    
    // Si no hay direcciones válidas (callejón sin salida), permitir reversa
    if (validDirs.length === 0 && oppositeDir !== Direction.NONE) {
      validDirs.push(oppositeDir);
    }
    
    return validDirs;
  }

  /**
   * Calcula la siguiente posición de grid dada una dirección
   * 
   * @param current - Posición actual
   * @param direction - Dirección de movimiento
   */
  private getNextGridPosition(current: GridPosition, direction: Direction): GridPosition {
    const deltas: Record<Direction, { x: number; y: number }> = {
      [Direction.NONE]: { x: 0, y: 0 },
      [Direction.UP]: { x: 0, y: -1 },
      [Direction.DOWN]: { x: 0, y: 1 },
      [Direction.LEFT]: { x: -1, y: 0 },
      [Direction.RIGHT]: { x: 1, y: 0 }
    };
    
    const delta = deltas[direction];
    return {
      gridX: current.gridX + delta.x,
      gridY: current.gridY + delta.y
    };
  }

  /**
   * Verifica si una posición de grid es válida (no es pared)
   * En implementación completa, esto consulta el Maze real
   * 
   * @param gridPos - Posición a verificar
   */
  private isValidTile(gridPos: GridPosition): boolean {
    // TODO: Implementar con datos reales del Maze
    // Por ahora, asumir válido dentro de bounds razonables
    return gridPos.gridX >= 0 && gridPos.gridX < 28 &&
           gridPos.gridY >= 0 && gridPos.gridY < 31;
  }

  /**
   * Obtiene la dirección opuesta a la dada
   * 
   * @param direction - Dirección de entrada
   */
  private getOppositeDirection(direction: Direction): Direction {
    switch (direction) {
      case Direction.UP: return Direction.DOWN;
      case Direction.DOWN: return Direction.UP;
      case Direction.LEFT: return Direction.RIGHT;
      case Direction.RIGHT: return Direction.LEFT;
      default: return Direction.NONE;
    }
  }

  /**
   * Transiciona al siguiente estado según el ciclo de IA
   * SCATTER <-> CHASE cíclico, FRIGHTENED por evento externo
   */
  private transitionToNextState(): void {
    if (this.currentState === GhostState.FRIGHTENED) {
      // Después de FRIGHTENED, volver a CHASE
      this.currentState = GhostState.CHASE;
      this.stateDuration = 20000; // 20 segundos de CHASE
    } else if (this.currentState === GhostState.SCATTER) {
      // SCATTER -> CHASE
      this.currentState = GhostState.CHASE;
      this.stateDuration = 20000; // 20 segundos de CHASE
    } else {
      // CHASE -> SCATTER
      this.currentState = GhostState.SCATTER;
      this.stateDuration = 7000; // 7 segundos de SCATTER
    }
    
    this.stateTimer = this.stateDuration;
    this.speed = this.baseSpeed;
  }

  /**
   * Activa el estado FRIGHTENED (píldora de poder)
   * 
   * @param duration - Duración del efecto en ms
   */
  public setFrightened(duration: number): void {
    if (this.currentState === GhostState.FRIGHTENED) {
      // Extender duración si ya está asustado
      this.stateTimer = duration;
      return;
    }
    
    this.currentState = GhostState.FRIGHTENED;
    this.stateDuration = duration;
    this.stateTimer = duration;
    this.speed = this.frightenedSpeed;
    
    // Invertir dirección inmediatamente para feedback visual
    this.direction = this.getOppositeDirection(this.direction);
    this.lastDirection = this.direction;
  }

  /**
   * Restaura estado normal después de FRIGHTENED
   */
  public restoreNormalState(): void {
    this.currentState = GhostState.CHASE;
    this.stateDuration = 20000;
    this.stateTimer = this.stateDuration;
    this.speed = this.baseSpeed;
  }

  /**
   * Actualiza la referencia a la posición de Pac-Man
   * Debe llamarse cada frame desde el GameLoop
   * 
   * @param gridPos - Posición de Pac-Man en grid
   */
  public updatePacmanPosition(gridPos: GridPosition): void {
    this.pacmanPosition = { ...gridPos };
  }

  /**
   * Obtiene el estado actual de IA (para debugging/UI)
   */
  public getState(): GhostState {
    return this.currentState;
  }

  /**
   * Obtiene el tiempo restante en el estado actual (ms)
   */
  public getStateTimeRemaining(): number {
    return this.stateTimer;
  }
}
