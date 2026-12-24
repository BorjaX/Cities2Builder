# Planificador de ciudades para Cities: Skylines II

Herramienta web en español para levantar una ciudad poco a poco: eliges un mapa del juego base, la herramienta diseña la ciudad entera (el **plan director**) y después la construye contigo fase a fase, con las instrucciones para hacer cada una en el juego.

## Arrancar

Necesitas Node.js 18 o posterior. No hay que instalar nada más.

    npm start

Abre la dirección que aparece (normalmente http://localhost:5180).

## Uso rápido

1. **Crecer**: elige uno de los 12 mapas del juego base, di hasta dónde quieres que crezca (de 30.000 habitantes a llenar el mapa) y pulsa **Empezar**. En unos 20 segundos a 4 minutos, según el mapa y el equipo, se diseña la ciudad completa.
2. **Plan director**: antes del primer paso ves qué va en cada sitio y por qué. Puedes mover el centro, cambiar el uso de una manzana, elegir cuántos habitantes quieres o pedir otra propuesta.
3. **Siguiente paso** construye la fase siguiente del plan y explica por qué toca, cuánto cuesta y qué casillas hay que comprar. **Automático** la construye hasta el final, a tres velocidades, y guarda cada diez fases. **Deshacer paso** vuelve atrás, también después de cerrar y abrir. **Ver el plan** enseña en gris lo que falta.
4. **Empieza aquí** te dice qué fase toca construir en el juego y cuándo pasar a la siguiente. Marca **Fase hecha** y sigue con la próxima.
5. **Ver pasos** en cada obra abre las instrucciones clic a clic, escritas con la ciudad tal como estaba en esa fase.

La herramienta no toca el juego: te dice qué construir y lo construyes tú.

Cómo decide el plan:

- **Centros y densidad.** Un centro principal y varios secundarios. Lo más denso va alrededor de cada uno y la densidad baja en cada anillo. Las casas con jardín ocupan como mucho el 15 % del suelo residencial.
- **Lo que molesta, lejos.** Industria al borde de la ciudad y a 1.500 m o más del centro. Centrales, basura y depuración, a 600 m de las viviendas; molinos, a 500 m; cocheras, a 250 m.
- **Carreteras.** Enlaces propios con la autopista (diamante o trompeta) con medidas de la norma 3.1-IC: 2 km entre enlaces, carril de cambio de velocidad, radios de 50 y 85 m. Glorietas de 40 y 56 m con 75 m libres hasta la calle siguiente. Puentes donde el río obligaría a dar un rodeo. Por hitos, las avenidas guardan su anchura final y se ensanchan cuando el juego lo permite.
- **Autopistas que no mueren.** Si la autopista del mapa acaba en la ciudad, se prolonga por el otro lado hasta la siguiente. Si pasa de largo, una circunvalación rodea la ciudad; si ya hay prolongación, se prueba además un arco exterior y se queda si no empeora los accesos. Los enlaces van donde hay más vecinos y empleos cerca, también en tramos con curva suave y, entre nudos muy juntos, como semienlaces.
- **Arterias con continuidad.** La avenida que entra desde la autopista mantiene su anchura hasta el centro y sale por otro lado. Ninguna avenida ancha acaba en una calle estrecha si puede seguir recta.
- **Nace junto a la entrada y crece hacia arriba.** Los primeros barrios se pegan al enlace por el que llega la gente. Cuando se acaba el suelo previsto, los solares cercanos a los centros y las estaciones se renuevan con más altura mientras el tráfico lo admita.
- **Metro y tranvía.** Todas las líneas llegan por vía a unas cocheras: sin ellas no salen trenes ni tranvías. Las curvas del metro tienen 90 m de radio o más.
- **Tren.** Una línea cruza el mapa de borde a borde junto a la autopista, con las estaciones en la propia línea.
- **Verde repartido.** Cada parque va donde más vecinos quedan lejos de uno, y no se juntan más de dos seguidos.
- **Suministros.** Luz, agua y desagüe van por delante de los vecinos. Los molinos de los primeros años se retiran al llegar una central grande; los que quedan van a 500 m o más de la ciudad. Todas las centrales grandes comparten una sola red de alta tensión.
- **Tráfico.** Se mide mientras se diseña. Si aprieta, se adelanta el metro o el siguiente enlace. Si ni así cabe, el plan se rehace más pequeño y te lo dice.
- **Dinero.** Los servicios caros esperan a que haya vecinos que los paguen.

Las partidas que empezaste con versiones anteriores se abren y siguen con su motor de entonces.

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
| Casillas | Cada fase dice qué casillas hay que comprar, también para los campos y minas. Por hitos, el plan intenta caber en los permisos que da cada uno; en algunas fases se pasa por unas pocas | comunidad |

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

    npm run comprobar            # todo, en paralelo
    npm run meta                 # plan director: 12 mapas en modo libre y por hitos, todas las fases, y fallos a propósito
    node tools/meta.mjs barrier_island libre      # una sola partida, con lo que falla y en qué fases
    node tools/meta-sabotaje.mjs                  # solo los fallos metidos a propósito
    npm run ciudades             # los 12 mapas en los dos modos: reglas fase a fase, caja y criterios
    node tools/comprobar.mjs ciudad     # validador sobre la ciudad completa
    node tools/comprobar.mjs pasos      # simulador: cada zona a partir de sus instrucciones
    node tools/comprobar.mjs textos     # un lector localiza cada clic solo con el texto del paso
    node tools/comprobar.mjs vacio      # la ciudad entera desde un mapa vacío
    node tools/comprobar.mjs sabotaje   # errores a propósito que deben detectarse
    node tools/comprobar.mjs azar 200 7 # 200 zonas al azar con la semilla 7
    node tools/comprobar.mjs crecer 45  # los 12 mapas con los dos motores, 45 fases cada uno, más deshacer, guardar, hitos y relieve

    node tools/criterios.mjs barrier_island 200        # criterios de urbanismo y tráfico, y reglas fase a fase
    node tools/informe.mjs barrier_island 200 a.png    # indicadores completos y plano en PNG
    node tools/pasos.mjs barrier_island 12             # las instrucciones en texto

`npm run ciudad` vuelve a generar `data/ciudad.json`.

## Cómo está hecho

| Carpeta | Contenido |
|---|---|
| `data/juego.json` | Todos los datos del juego con fuente, versión y estado (verificado, comunidad, estimado) |
| `data/mapas.json` | Esquema propio de los 12 mapas base: agua, montaña, autopistas y punto de partida (estimado) |
| `src/core/director.js` | Plan director: centros, usos, distancias, industria, parques y anillos de densidad |
| `src/core/red.js`, `ronda5.js`, `enlaces.js`, `tren5.js`, `metro5.js` | Circunvalaciones y prolongaciones, red de avenidas y puentes de todo el mapa, enlaces según la 3.1-IC, tren pasante y metro por cobertura |
| `src/core/obra5.js`, `plan5.js` | Levanta la ciudad del plan fase a fase, la guarda y la repite al jugar |
| `src/check/meta.js` | Comprobador del plan director, sin código del generador |
| `src/core/trama.js`, `manzanas.js` | Red del motor anterior y división orgánica de los barrios |
| `src/core/trafico.js` | Medidor de tráfico en hora punta (gravedad y reparto por el camino más rápido, tasas estimadas) |
| `src/core/recursos.js`, `suministro.js`, `extractor.js` | Recursos y corriente, red eléctrica con sus límites, industria especializada |
| `src/core/autopista.js` | Autopistas de dos calzadas, enlaces y circunvalación |
| `src/core/crecer.js` | Partidas, y el crecimiento del motor anterior |
| `src/core/urbe.js`, `viario.js`, `equipar.js` | Centro, densidad y renovación; ensanches, segundas conexiones y autobuses; equipamientos y grandes obras |
| `src/core/economia.js` | Dinero, puntos de desarrollo, distritos y políticas |
| `src/core` | Terreno, modelo con deshacer, celdas, trazados, ciudad, pasos, diagnóstico, exportación |
| `src/check` | Validador, simulador de pasos y lector de textos, con geometría propia y sin código del generador; reglas del juego y criterios de urbanismo |
| `src/ui` | Mapa, paneles, reproductor, edición y 3D |

El plano guarda calles, parcelas y edificios. Los pasos se compilan a partir de esos objetos y un simulador independiente los ejecuta y compara el resultado antes de enseñártelos.

## Revisión

El plan director lo han mirado tres revisores automáticos con papeles de experto (urbanista, ingeniero de caminos y jugador), nuevos en cada ronda; no son personas. En la quinta ronda ninguno vio fallos graves, con notas entre 6,5 y 8. Lo que piden mejorar está en [TASKS.md](TASKS.md).

![Barrier Island con el plan director: 597.234 habitantes](capturas/24-barrier-island-plan-director.png)

El motor anterior lo puntuaron antes otros cuatro revisores automáticos con papeles de experto en seis rondas. Últimas notas: uso 9,0; ingeniería de caminos 8,8; construcción de ciudades 8,3; Cities: Skylines II 8,0. El detalle también está en [TASKS.md](TASKS.md).

## Qué debes saber

- El juego elige los edificios y puede repartir una franja pintada en parcelas distintas. Lo que queda fijado son las calles, las celdas y el tipo de zona.
- El diagnóstico y el tráfico son aproximaciones, no el simulador del juego. Las tasas de viajes y las capacidades son estimaciones propias: sirven para comparar trazados, no para predecir atascos exactos.
- En **Crecer**, los habitantes de cada hito, la demanda y el ritmo son estimaciones. La red de autopistas del mapa también es aproximada: si la entrada no coincide con tu partida, usa «Mover el punto de partida».
- El terreno de la ciudad de ejemplo (Alba de la Ría) es inventado: para construir el plano tal cual hay que llevar antes el mapa de alturas al editor (Llevar al juego > Mapa de alturas), o cargar el de tu propio mapa.
- El simulador no ejecuta los pasos de alta tensión, metro, tranvía, autobús ni arbolado. En la interfaz salen marcados como «sin simular».
- El dinero es orientativo: los premios de cada hito, los puntos, los préstamos y las tasas son de la guía 1.7 de WikiSkylines, pero lo que rinde cada impuesto y el precio de las casillas son estimaciones. El nivel de cada nodo de desarrollo y los nombres de políticas y mejoras también.
- Los edificios singulares que piden edificios de nivel 5 no se colocan solos: el plano no puede saber el nivel de los edificios. El panel dice qué falta para cada uno.
- El tráfico descuenta viajes con el exterior cuando la ciudad tiene tren de viajeros (18 %), mercancías por tren (15 %), puerto de carga (8 %), puerto de pasajeros (4 %) y aeropuerto (5 %). Son estimaciones propias, sin contrastar con el juego, y de ellas depende que las ciudades mayores no se atasquen.
- El consumo de agua por vecino está ajustado con una partida contada en un foro, no con un dato oficial.
- No usa la central hidroeléctrica (hay que levantar una presa a mano según el río) ni el metro en superficie.
- **Nada de esto se ha probado dentro de Cities: Skylines II.** Es un proyecto de aficionado, sin relación con Colossal Order ni Paradox Interactive, y no incluye archivos del juego.
