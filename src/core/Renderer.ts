/**
 * Renderer - Sistema de renderizado en Canvas 2D
 * 
 * Responsabilidad única: Gestionar todo el dibujo en el canvas.
 * Encapsula el contexto 2D y proporciona métodos de alto nivel
 * para renderizar entidades, UI y efectos visuales.
 * 
 * Patrón Facade: Simplifica la API de Canvas para el resto del sistema
 * 
 * @author Principal Game Architect
 * @version 1.0
 */

import { GameState } from '../types';

// GameState import se mantiene para futura expansión aunque no se use directamente
// en esta versión, está disponible para métodos que puedan necesitarlo
void GameState; // Evitar warning de unused import en strict mode

export interface RenderConfig {
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: RenderConfig;

  /**
   * Constructor inicializa canvas y contexto
   * 
   * @param canvasId - ID del elemento canvas en el DOM
   * @param config - Configuración de renderizado
   */
  constructor(canvasId: string, config: RenderConfig) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    
    if (!canvas) {
      throw new Error(`Canvas element with id "${canvasId}" not found`);
    }
    
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.config = config;
    
    // Configurar dimensiones del canvas
    this.resize();
  }

  /**
   * Ajusta el canvas a las dimensiones configuradas
   * Soporta escalado para HiDPI/Retina displays
   */
  public resize(): void {
    const dpr = window.devicePixelRatio || 1;
    
    this.canvas.width = this.config.canvasWidth * dpr;
    this.canvas.height = this.config.canvasHeight * dpr;
    
    this.canvas.style.width = `${this.config.canvasWidth}px`;
    this.canvas.style.height = `${this.config.canvasHeight}px`;
    
    // Escalar contexto para coordenadas lógicas consistentes
    this.ctx.scale(dpr, dpr);
  }

  /**
   * Limpia el canvas con el color de fondo
   * Debe llamarse al inicio de cada frame
   */
  public clear(): void {
    this.ctx.fillStyle = this.config.backgroundColor;
    this.ctx.fillRect(0, 0, this.config.canvasWidth, this.config.canvasHeight);
  }

  /**
   * Obtiene el contexto 2D para operaciones directas
   * Usar con precaución para mantener encapsulamiento
   */
  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Obtiene el canvas DOM element
   */
  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Renderiza texto centrado en pantalla
   * Útil para mensajes de UI, game over, etc.
   * 
   * @param text - Texto a renderizar
   * @param fontSize - Tamaño de fuente en píxeles
   * @param color - Color del texto
   * @param yOffset - Offset vertical desde el centro
   */
  public renderCenteredText(
    text: string,
    fontSize: number,
    color: string,
    yOffset: number = 0
  ): void {
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.font = `bold ${fontSize}px 'Press Start 2P', monospace`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    
    const x = this.config.canvasWidth / 2;
    const y = this.config.canvasHeight / 2 + yOffset;
    
    // Sombra para mejor legibilidad
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    this.ctx.shadowBlur = 4;
    this.ctx.shadowOffsetX = 2;
    this.ctx.shadowOffsetY = 2;
    
    this.ctx.fillText(text, x, y);
    this.ctx.restore();
  }

  /**
   * Renderiza texto en posición específica
   * 
   * @param text - Texto a renderizar
   * @param x - Posición X
   * @param y - Posición Y
   * @param fontSize - Tamaño de fuente
   * @param color - Color del texto
   * @param align - Alineación horizontal ('left', 'center', 'right')
   */
  public renderText(
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color: string,
    align: CanvasTextAlign = 'left'
  ): void {
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.font = `${fontSize}px 'Press Start 2P', monospace`;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = 'top';
    
    this.ctx.fillText(text, x, y);
    this.ctx.restore();
  }

  /**
   * Renderiza un rectángulo con borde
   * Útil para UI, botones, highlight de selección
   * 
   * @param x - Posición X
   * @param y - Posición Y
   * @param width - Ancho
   * @param height - Alto
   * @param fillColor - Color de relleno (opcional)
   * @param borderColor - Color de borde
   * @param borderWidth - Grosor de borde
   */
  public renderRect(
    x: number,
    y: number,
    width: number,
    height: number,
    fillColor: string | null,
    borderColor: string,
    borderWidth: number = 2
  ): void {
    this.ctx.save();
    
    if (fillColor) {
      this.ctx.fillStyle = fillColor;
      this.ctx.fillRect(x, y, width, height);
    }
    
    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = borderWidth;
    this.ctx.strokeRect(x, y, width, height);
    
    this.ctx.restore();
  }

  /**
   * Renderiza una línea
   * 
   * @param x1 - X inicial
   * @param y1 - Y inicial
   * @param x2 - X final
   * @param y2 - Y final
   * @param color - Color de la línea
   * @param width - Grosor de la línea
   */
  public renderLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width: number = 1
  ): void {
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  /**
   * Renderiza un círculo
   * 
   * @param x - Centro X
   * @param y - Centro Y
   * @param radius - Radio
   * @param fillColor - Color de relleno
   * @param borderColor - Color de borde (opcional)
   */
  public renderCircle(
    x: number,
    y: number,
    radius: number,
    fillColor: string,
    borderColor: string | null = null
  ): void {
    this.ctx.save();
    
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    
    if (fillColor) {
      this.ctx.fillStyle = fillColor;
      this.ctx.fill();
    }
    
    if (borderColor) {
      this.ctx.strokeStyle = borderColor;
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  /**
   * Efecto de parpadeo para elementos de UI
   * 
   * @param text - Texto a parpadear
   * @param fontSize - Tamaño de fuente
   * @param color - Color
   * @param currentTime - Tiempo actual en ms (para calcular fase)
   * @param interval - Intervalo de parpadeo en ms
   */
  public renderBlinkingText(
    text: string,
    fontSize: number,
    color: string,
    currentTime: number,
    interval: number = 500
  ): void {
    const isVisible = Math.floor(currentTime / interval) % 2 === 0;
    
    if (isVisible) {
      this.renderCenteredText(text, fontSize, color);
    }
  }

  /**
   * Renderiza overlay semi-transparente
   * Útil para pause, game over, transiciones
   * 
   * @param alpha - Opacidad (0-1)
   * @param color - Color del overlay
   */
  public renderOverlay(alpha: number, color: string = '#000000'): void {
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.globalAlpha = alpha;
    this.ctx.fillRect(0, 0, this.config.canvasWidth, this.config.canvasHeight);
    this.ctx.restore();
  }

  /**
   * Renderiza HUD de puntuación y vidas
   * 
   * @param score - Puntuación actual
   * @param highScore - Mejor puntuación
   * @param lives - Vidas restantes
   * @param level - Nivel actual
   */
  public renderHUD(
    score: number,
    highScore: number,
    lives: number,
    level: number
  ): void {
    this.ctx.save();
    
    // Fuente pequeña para HUD
    this.ctx.font = '16px "Press Start 2P", monospace';
    this.ctx.textBaseline = 'top';
    
    // Score
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillText(`SCORE: ${score.toString().padStart(6, '0')}`, 10, 10);
    
    // High Score (centrado)
    this.ctx.textAlign = 'center';
    this.ctx.fillText(
      `HIGH: ${highScore.toString().padStart(6, '0')}`,
      this.config.canvasWidth / 2,
      10
    );
    
    // Level (derecha)
    this.ctx.textAlign = 'right';
    this.ctx.fillText(`LEVEL: ${level}`, this.config.canvasWidth - 10, 10);
    
    // Vidas (abajo izquierda)
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'bottom';
    this.ctx.fillText(`LIVES: ${lives}`, 10, this.config.canvasHeight - 10);
    
    this.ctx.restore();
  }

  /**
   * Renderiza pantalla de menú principal
   * 
   * @param currentTime - Tiempo actual para efectos de parpadeo
   */
  public renderMenu(currentTime: number): void {
    // Título
    this.renderCenteredText('PAC-MAN', 64, '#FFFF00', -80);
    
    // Subtítulo parpadeante
    this.renderBlinkingText('PRESS START', 24, '#FFFFFF', currentTime, 400);
    
    // Instrucciones
    this.renderText('WASD / ARROW KEYS TO MOVE', 10, this.config.canvasHeight - 80, 16, '#CCCCCC');
    this.renderText('EAT POWER PELLETS TO SCARE GHOSTS', 10, this.config.canvasHeight - 60, 16, '#CCCCCC');
  }

  /**
   * Renderiza pantalla de Game Over
   * 
   * @param score - Puntuación final
   * @param currentTime - Tiempo actual para efectos
   */
  public renderGameOver(score: number, currentTime: number): void {
    // Overlay oscuro
    this.renderOverlay(0.7);
    
    // Game Over
    this.renderCenteredText('GAME OVER', 48, '#FF0000', -40);
    
    // Score final
    this.renderCenteredText(`FINAL SCORE: ${score}`, 24, '#FFFFFF', 20);
    
    // Restart parpadeante
    this.renderBlinkingText('PRESS ENTER TO RESTART', 20, '#FFFF00', currentTime, 300);
  }

  /**
   * Renderiza pantalla de pausa
   */
  public renderPaused(): void {
    // Overlay semi-transparente
    this.renderOverlay(0.5);
    
    // Texto de pausa
    this.renderCenteredText('PAUSED', 48, '#FFFFFF');
    this.renderCenteredText('PRESS P TO RESUME', 20, '#CCCCCC', 50);
  }

  /**
   * Aplica efecto de scanlines retro (opcional)
   * 
   * @param intensity - Intensidad del efecto (0-1)
   */
  public applyScanlines(intensity: number = 0.1): void {
    this.ctx.save();
    this.ctx.fillStyle = `rgba(0, 0, 0, ${intensity})`;
    
    const lineHeight = 2;
    for (let y = 0; y < this.config.canvasHeight; y += lineHeight * 2) {
      this.ctx.fillRect(0, y, this.config.canvasWidth, lineHeight);
    }
    
    this.ctx.restore();
  }
}
