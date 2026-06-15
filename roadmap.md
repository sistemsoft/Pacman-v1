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
- [x] Clase PacMan con movimiento y colisiones COMPLETA ✅
  - [x] Movimiento basado en grid con buffering de inputs
  - [x] Detección de colisiones con paredes del maze
  - [x] Sistema de animación de boca (waka-waka)
  - [x] Consumo de pellets y power pellets
  - [x] Warp tunnel (teletransporte por los lados)
  - [x] Sistema de vidas y puntuación
- [x] Clase Ghost con Máquina de Estados (IA) COMPLETA ✅
  - [x] Estado CHASE (persecución) - Distancia Manhattan
  - [x] Estado SCATTER (dispersión) - Esquinas asignadas
  - [x] Estado FRIGHTENED (asustado) - Movimiento aleatorio
  - [x] Transiciones entre estados
  - [x] Comportamientos únicos por tipo (Blinky, Pinky, Inky, Clyde)
- [ ] Sistema de colisiones entre entidades

## Fase 3: Tablero y Nivel
- [x] Clase Maze/Board COMPLETA ✅
  - [x] Grid 2D con layout clásico de Pac-Man
  - [x] Sistema de tiles (paredes, pellets, power pellets)
  - [x] Consumo de pellets con tracking de estado
  - [x] Renderizado del laberinto
  - [x] Warp tunnel integrado
  - [x] Posiciones iniciales de Pac-Man y fantasmas
- [ ] Integración completa Maze-Pacman-Ghosts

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

**Estado Actual:** Fase 2 y 3 completadas parcialmente - PacMan y Maze implementados con todas las funcionalidades core. Ghost IA ya estaba completa desde la fase inicial.

**Próximo Hito:** Integrar todas las entidades en el GameLoop y completar sistema de colisiones entre Pac-Man y fantasmas.
