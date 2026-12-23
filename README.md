# Planificador de ciudades para Cities: Skylines II

Herramienta web en español para levantar una ciudad poco a poco: eliges un mapa del juego base, pulsas **Siguiente paso** y la ciudad crece desde cero, fase a fase, con las instrucciones para construir cada una en el juego.

## Arrancar

Necesitas Node.js 18 o posterior. No hay que instalar nada más.

    npm start

Abre la dirección que aparece (normalmente http://localhost:5180).

## Uso rápido

1. **Crecer**: elige uno de los 12 mapas del juego base y pulsa **Empezar**.
2. **Siguiente paso** añade una sola cosa (un barrio, los servicios que faltan, más electricidad, una línea de autobús) y explica por qué toca ahora, cuánto cuesta y qué casillas hay que comprar. **Automático** construye la ciudad del tirón, sin pausas, a tres velocidades, y **Deshacer paso** vuelve atrás.
3. **Empieza aquí** te dice qué fase toca construir en el juego, qué casillas comprar y cuándo pasar a la siguiente. Marca **Fase hecha** y sigue con la próxima.
4. **Ver pasos** en cada obra abre las instrucciones clic a clic. El plano se enseña como estaba en esa fase, aunque la ciudad haya seguido creciendo.

La herramienta no toca el juego: te dice qué construir y lo construyes tú.

La ciudad se planifica como un conjunto, no pieza a pieza:

- **Centro y densidad.** Hay un centro junto a la entrada y un subcentro en cada núcleo nuevo. Lo más denso va cerca y la densidad baja hacia fuera. Las casitas de los primeros años se renuevan cuando quedan en pleno centro, y los barrios grandes se pintan por etapas.
- **Red viaria.** Entrada a distinto nivel, autopistas de dos calzadas, avenidas que siguen la costa y el relieve, colectoras, calles en T y glorietas según la carga. Las calles se ensanchan cuando se cargan y ningún barrio grande depende de un solo camino.
- **Circunvalación y puentes.** Si el mapa lo permite (Barrier Island, River Delta y Sweeping Plains), se construye una circunvalación con radios de 600 m y enlaces directos a la autopista cuando el tráfico la justifica o la ciudad pasa de 64.000 vecinos. La ciudad salta a otras orillas e islas con puentes, y no deja a más de 8.000 vecinos dependiendo de uno solo salvo como último recurso.
- **Servicios.** Colegio, clínica y correo dentro de los barrios; los grandes edificios públicos, en manzanas propias. Autobús, tranvía, metro, tren, puerto, aeropuerto y carriles bici cuando toca.
- **Agua.** Barrios y paseos junto a la orilla.
- **Dinero y desarrollo.** Caja prevista, impuestos recomendados, cuándo esperar y, en el modo por hitos, en qué gastar los puntos de desarrollo.

**Calidad de la ciudad**, en el panel, mide unos 28 criterios de urbanismo y tráfico y dice cuáles fallan. El tráfico se ve en **Capas > Tráfico**.

**Reiniciar mapa**, al final del panel, vuelve a empezar en el mismo mapa. Se guardan hasta cuatro ciudades anteriores por mapa: se recuperan desde **Elegir otro mapa**.

Se guarda solo, con una partida por mapa. Puedes jugar con todo desbloqueado o por hitos.

### Usar el relieve exacto

El relieve de los mapas es un esquema aproximado (unos 70 m de margen en costas y montañas). Para tener el exacto: en el juego, Editor > carga el mapa > Terreno > **Export heightmap**, y carga ese PNG en «Usar el relieve exacto del juego». El nivel del mar se calcula solo.

### Reglas del juego que sigue

| Tema | Regla | Estado |
|---|---|---|
| Electricidad | 40 MW por calle, 80 MW por transformador; las centrales grandes necesitan alta tensión y transformador | comunidad |
| Agua | Bomba subterránea solo sobre acuífero limpio; vertidos aguas abajo de las tomas; tuberías dentro de las calles | diario oficial |
| Basura y centrales | Polígono técnico junto a la industria y a sotavento; viviendas a 380 m o más de carbón, vertedero e incineradora | criterio propio sobre reglas del juego |
| Industria especializada | Edificio junto a la calle y área de trabajo sobre su recurso; ganado y piedra no lo necesitan | diario oficial |
| Casillas | Cada fase dice qué casillas hay que comprar, también para los campos y minas | comunidad |

`src/check/reglas.js` las comprueba en cada mapa.

### Ajustar a tu partida

En **Ajustar a tu partida** puedes decir en qué hito vas de verdad (el juego los da por experiencia y el plan la calcula por población) y por dónde salen la vía de tren y la línea de alta tensión de tu mapa.

### Marcar los recursos reales

La cantidad de recursos de cada mapa es conocida, pero no su posición: la del planificador es una estimación. En **Capas > Recursos naturales** puedes marcar o borrar yacimientos y cambiar el viento copiando lo que ves en el juego. Se recuerda para cada mapa; hazlo antes de empezar la ciudad.

## Diseñar una zona suelta

1. **Nueva zona**: escribe «zona de oficinas para 5.000 empleos junto a la autopista» o elige un tipo y haz clic en el plano.
2. Elige una de las tres propuestas y pulsa **Crear esta zona**.
3. **Ver cómo se construye**: reproductor con menú, herramienta, modo, clics, medidas en metros y celdas, elevación y coste.

Atajos: rueda para acercar, flechas para mover, Ctrl+Z y Ctrl+Y, Ctrl+S. En los pasos: flechas izquierda y derecha, y espacio para reproducir.

## Comprobaciones

    npm run comprobar            # todo, en paralelo (unos cuatro minutos)
    npm run ciudades             # los 12 mapas en los dos modos: reglas fase a fase, caja y criterios
    node tools/comprobar.mjs ciudad     # validador sobre la ciudad completa
    node tools/comprobar.mjs pasos      # simulador: cada zona a partir de sus instrucciones
    node tools/comprobar.mjs textos     # un lector localiza cada clic solo con el texto del paso
    node tools/comprobar.mjs vacio      # la ciudad entera desde un mapa vacío
    node tools/comprobar.mjs sabotaje   # errores a propósito que deben detectarse
    node tools/comprobar.mjs azar 200 7 # 200 zonas al azar con la semilla 7
    node tools/comprobar.mjs crecer 45  # los 12 mapas, 45 fases cada uno, más deshacer, guardar, hitos y relieve

    node tools/criterios.mjs barrier_island 200        # criterios de urbanismo y tráfico, y reglas fase a fase
    node tools/informe.mjs barrier_island 200 a.png    # indicadores completos y plano en PNG
    node tools/pasos.mjs barrier_island 12             # las instrucciones en texto

`npm run ciudad` vuelve a generar `data/ciudad.json`.

## Cómo está hecho

| Carpeta | Contenido |
|---|---|
| `data/juego.json` | Todos los datos del juego con fuente, versión y estado (verificado, comunidad, estimado) |
| `data/mapas.json` | Esquema propio de los 12 mapas base: agua, montaña, autopistas y punto de partida (estimado) |
| `src/core/trama.js`, `manzanas.js` | Red de avenidas sobre un campo de direcciones y división orgánica de los barrios |
| `src/core/trafico.js` | Medidor de tráfico en hora punta (gravedad y reparto por el camino más rápido, tasas estimadas) |
| `src/core/recursos.js`, `suministro.js`, `extractor.js` | Recursos y corriente, red eléctrica con sus límites, industria especializada |
| `src/core/autopista.js` | Autopistas de dos calzadas, enlaces y circunvalación |
| `src/core/crecer.js` | Decide y ejecuta cada fase del crecimiento |
| `src/core/urbe.js`, `viario.js`, `equipar.js` | Centro, densidad y renovación; ensanches, segundas conexiones y autobuses; equipamientos y grandes obras |
| `src/core/economia.js` | Dinero, puntos de desarrollo, distritos y políticas |
| `src/core` | Terreno, modelo con deshacer, celdas, trazados, ciudad, pasos, diagnóstico, exportación |
| `src/check` | Validador, simulador de pasos y lector de textos, con geometría propia y sin código del generador; reglas del juego y criterios de urbanismo |
| `src/ui` | Mapa, paneles, reproductor, edición y 3D |

El plano guarda calles, parcelas y edificios. Los pasos se compilan a partir de esos objetos y un simulador independiente los ejecuta y compara el resultado antes de enseñártelos.

## Revisión

Cuatro revisores automáticos con papeles de experto (no son personas) puntuaron la herramienta en seis rondas. Últimas notas: uso 9,0; ingeniería de caminos 8,8; construcción de ciudades 8,3; Cities: Skylines II 8,0. El detalle y lo que piden para mejorar está en [TASKS.md](TASKS.md).

![Barrier Island en la fase 186](capturas/23-barrier-island-fase-186.jpg)

## Qué debes saber

- El juego elige los edificios y puede repartir una franja pintada en parcelas distintas. Lo que queda fijado son las calles, las celdas y el tipo de zona.
- El diagnóstico y el tráfico son aproximaciones, no el simulador del juego. Las tasas de viajes y las capacidades son estimaciones propias: sirven para comparar trazados, no para predecir atascos exactos.
- En **Crecer**, los habitantes de cada hito, la demanda y el ritmo son estimaciones. La red de autopistas del mapa también es aproximada: si la entrada no coincide con tu partida, usa «Mover el punto de partida».
- El terreno de la ciudad de ejemplo (Alba de la Ría) es inventado: para construir el plano tal cual hay que llevar antes el mapa de alturas al editor (Llevar al juego > Mapa de alturas), o cargar el de tu propio mapa.
- El simulador no ejecuta los pasos de alta tensión, metro, tranvía, autobús ni arbolado. En la interfaz salen marcados como «sin simular».
- El dinero es orientativo: los premios de cada hito, los puntos, los préstamos y las tasas son de la guía 1.7 de WikiSkylines, pero lo que rinde cada impuesto y el precio de las casillas son estimaciones. El nivel de cada nodo de desarrollo y los nombres de políticas y mejoras también.
- Los edificios singulares que piden edificios de nivel 5 no se colocan solos: el plano no puede saber el nivel de los edificios. El panel dice qué falta para cada uno.
- Solo tres mapas tienen sitio para una circunvalación. En Archipelago Haven la ciudad se para en torno a 28.000 vecinos porque el plan no deja a más de 8.000 dependiendo de un solo puente; puedes quitar ese tope en «Ajustar a tu partida».
- No usa la central hidroeléctrica (hay que levantar una presa a mano según el río) ni el metro en superficie.
- **Nada de esto se ha probado dentro de Cities: Skylines II.** Es un proyecto de aficionado, sin relación con Colossal Order ni Paradox Interactive, y no incluye archivos del juego.
