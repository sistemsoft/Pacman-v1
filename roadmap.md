# Roadmap - Pac-Man Clone Architecture

## Fase 1: Arquitectura Base ✅
- [x] Setup de estructura de directorios
- [x] Definición de tipos e interfaces core
- [x] Implementación de GameState enum
- [x] Implementación de Direction enum
- [x] Clase abstracta Entity
- [x] InputManager para manejo de teclado
- [x] GameLoop principal
- [x] Renderer para Canvas

## Fase 2: Entidades del Juego 🔄
- [ ] Clase PacMan con movimiento y colisiones
- [x] Clase Ghost con Máquina de Estados (IA) COMPLETA ✅
  - [x] Estado CHASE (persecución) - Distancia Manhattan
  - [x] Estado SCATTER (dispersión) - Esquinas asignadas
  - [x] Estado FRIGHTENED (asustado) - Movimiento aleatorio
  - [x] Transiciones entre estados
  - [x] Comportamientos únicos por tipo (Blinky, Pinky, Inky, Clyde)
- [ ] Sistema de colisiones entre entidades

## Fase 3: Tablero y Nivel
- [ ] Clase Maze/Board
- [ ] Sistema de grid/tiles
- [ ] Píldoras normales y de poder
- [ ] Detección de colisión con paredes

## Fase 4: Sistema de Juego
- [ ] Gestión de puntuación
- [ ] Vidas y game over
- [ ] Niveles y dificultad progresiva
- [ ] Power-ups y temporizadores

## Fase 5: Renderizado y UI
- [ ] Dibujado de personajes y maze
- [ ] Animaciones básicas
- [ ] Menú principal
- [ ] Pantalla de Game Over
- [ ] HUD de puntuación

## Fase 6: Optimización y Refinamiento
- [ ] Pathfinding optimizado (A* o BFS)
- [ ] Pool de objetos para rendimiento
- [ ] Configuración ajustable
- [ ] Testing y debugging tools

---

**Estado Actual:** Fase 1 completada - Arquitectura base implementada con clases principales, tipos TypeScript estrictos, y estructura modular lista para expansión.

**Próximo Hito:** Implementar lógica completa de PacMan y la IA de fantasmas con máquina de estados.
