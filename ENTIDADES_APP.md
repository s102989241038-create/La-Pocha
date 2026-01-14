# ENTIDADES CENTRALES - La Pocha

## Las 3 Entidades Principales

### 1. USUARIO
**Qué es:**
- La persona que usa la aplicación
- Puede estar autenticado o en modo invitado

**Contiene:**
- Nombre/Email
- Logros desbloqueados
- Estadísticas agregadas (victorias, partidas totales, récords)
- Preferencias y configuración
- Progreso y nivel

**Reglas:**
- Se crea al iniciar sesión o usar modo invitado
- Se modifica en: Perfil, Ajustes
- Se muestra en: Perfil, Logros, Estadísticas Globales

---

### 2. PARTIDA
**Qué es:**
- Una sesión de juego completa
- Desde la configuración inicial hasta el final

**Contiene:**
- Jugadores participantes
- Rondas jugadas (historial de cada ronda)
- Estado: `en_curso` o `finalizada`
- Configuración (modo, baraja, reglas)
- Puntuaciones finales

**Reglas:**
- Se crea en: Configuración (setup)
- Se modifica en: Juego activo (game)
- Se muestra en: Juego activo, Resultados finales
- Una vez finalizada → pasa a Historial (solo lectura)

---

### 3. HISTORIAL
**Qué es:**
- Colección de partidas finalizadas
- Solo lectura (no se modifica)

**Contiene:**
- Lista de partidas cerradas
- Cada partida incluye: jugadores, rondas, resultado final
- Ordenadas por fecha (más reciente primero)

**Reglas:**
- Solo se muestra (nunca se modifica directamente)
- Se muestra en: Historial de Partidas
- Las partidas se añaden automáticamente al finalizar

---

## Separación de Responsabilidades

### ❌ NO MEZCLAR
- **Usuario** ≠ **Partida**: Las estadísticas del usuario son agregadas, no una partida específica
- **Partida** ≠ **Historial**: Una partida en curso es editable, en historial es solo lectura
- **Usuario** ≠ **Historial**: El historial muestra partidas, no estadísticas del usuario

### ✅ REGLAS CLARAS
1. **Partida en curso** → Se puede modificar (añadir rondas, editar)
2. **Partida finalizada** → Solo lectura (pasa a Historial)
3. **Estadísticas Usuario** → Agregadas de todas las partidas
4. **Historial** → Solo muestra, nunca modifica










