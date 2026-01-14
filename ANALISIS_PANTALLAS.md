# ANÁLISIS DE PANTALLAS - Responsabilidades

## Pregunta Clave: ¿Muestra, Modifica o Resume?

### ✅ PANTALLAS CLARAS (Una sola responsabilidad)

#### 1. `welcome-screen` - AUTENTICACIÓN
- **Propósito**: Modifica Usuario (crea cuenta/inicia sesión)
- **Entidad**: Usuario
- **Acción**: Modifica
- ✅ **CLARO**: Solo autenticación

#### 2. `menu` - NAVEGACIÓN
- **Propósito**: Muestra opciones de navegación
- **Entidad**: Ninguna (navegación)
- **Acción**: Muestra
- ✅ **CLARO**: Solo navegación

#### 3. `setup` - CONFIGURACIÓN DE PARTIDA
- **Propósito**: Modifica Partida (configura antes de empezar)
- **Entidad**: Partida
- **Acción**: Modifica
- ✅ **CLARO**: Solo configuración

#### 4. `game` - JUEGO ACTIVO
- **Propósito**: Muestra y Modifica Partida (juego en curso)
- **Entidad**: Partida
- **Acción**: Muestra + Modifica
- ✅ **CLARO**: Partida en curso (editable)

#### 5. `final-results` - RESULTADOS FINALES
- **Propósito**: Muestra Partida finalizada
- **Entidad**: Partida
- **Acción**: Muestra
- ✅ **CLARO**: Solo lectura (partida finalizada)

#### 6. `history-menu` - HISTORIAL
- **Propósito**: Muestra Historial (partidas finalizadas)
- **Entidad**: Historial
- **Acción**: Muestra
- ✅ **CLARO**: Solo lectura

#### 7. `achievements-menu` - LOGROS
- **Propósito**: Muestra Logros del Usuario
- **Entidad**: Usuario
- **Acción**: Muestra
- ✅ **CLARO**: Solo lectura

---

### ⚠️ PANTALLAS CON MEZCLAS (Necesitan clarificación)

#### 8. `profile-menu` - PERFIL
- **Propósito ACTUAL**: 
  - Muestra Usuario (progreso, estadísticas)
  - Modifica Usuario (preferencias, cuenta)
  - Resume Usuario (estadísticas agregadas)
- **Entidad**: Usuario
- **Problema**: Hace las 3 cosas (mostrar + modificar + resumir)
- 🔧 **SOLUCIÓN**: Separar en secciones claras con títulos

#### 9. `global-stats-menu` - ESTADÍSTICAS GLOBALES
- **Propósito ACTUAL**:
  - Muestra resumen de todas las partidas
  - Muestra ranking de jugadores
  - Permite borrar datos (modifica)
- **Entidad**: Usuario (estadísticas agregadas)
- **Problema**: Muestra + Modifica
- 🔧 **SOLUCIÓN**: Clarificar que es solo lectura (el borrar es acción destructiva, no modificación normal)

#### 10. `settings-menu` - AJUSTES
- **Propósito ACTUAL**:
  - Modifica Usuario (preferencias)
  - Modifica Configuración (reglas de puntuación)
- **Entidad**: Usuario + Configuración Global
- **Problema**: Mezcla preferencias de usuario con configuración global
- 🔧 **SOLUCIÓN**: Separar visualmente en secciones

---

## REGLAS DE CLARIFICACIÓN

### Para cada pantalla, preguntar:
1. **¿Qué entidad maneja?** (Usuario / Partida / Historial)
2. **¿Qué acción realiza?** (Muestra / Modifica / Resume)
3. **¿Hace más de una cosa?** → Simplificar o separar visualmente

### Separación Visual
- Si una pantalla hace múltiples cosas, usar secciones claras con títulos
- Cada sección debe tener un propósito único
- Los botones de acción deben estar claramente separados de la visualización










