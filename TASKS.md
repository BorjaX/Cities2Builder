# Progreso

Inicio: 22-12-2026 12:26 · Objetivo: ~3 h

## Decisiones
- Sin dependencias: JavaScript puro (módulos ES) + servidor estático de Node. `npm start` y listo.
- El plano guarda objetos (calles, parcelas, edificios); los pasos se *compilan* a partir de ellos y un simulador escrito aparte los ejecuta y compara.
- Todo tramo recto mide un múltiplo de 8 m; solo se zonifican celdas de tramos rectos. Los enlaces oblicuos que terminan encajando en una calle existente no llevan parcelas.
- Si las celdas de dos calles se solapan sin estar alineadas, manda la calle construida antes (regla estimada, ver `data/juego.json`).

## Hecho
- [x] Datos: wiki (carreteras, zonas, servicios, hitos, residencial, notas 1.7) y código fuente de OSM Importer
- [x] Motor: terreno, red, celdas (seguras/posibles), trazados, parcelas, parques
- [x] Validador y simulador independientes (`npm run comprobar`)
- [x] Ciudad «Alba de la Ría»: 510.000 hab., 0 errores, 126/126 zonas reconstruidas, 200/200 al azar (13:03)
- [ ] Interfaz, diagnóstico en pantalla, edición, exportaciones, 3D
- [ ] Prueba en navegador, revisión visual, crítica externa (máx. 2 rondas)
- [x] Interfaz completa: plano, capas, buscador, minimapa, nueva zona (frase, clic, dibujo), pasos, diagnóstico, edición, exportación, 3D
- [x] Prueba en navegador: crear oficinas, pasos, provocar problema, arreglar, exportar, recargar (idéntico)
- [x] Ciudad entera reconstruida desde un mapa vacío; 14/14 sabotajes detectados; 600 zonas al azar con 3 semillas (13:25)
- [x] Crítica externa, ronda 1 (13:33). 14 fallos; corregidos:
  - Textos: lector independiente que localiza 9.898 de 9.898 clics solo con lo escrito (error máximo 0,75 m); giros con sentido, aceras y celdas para zonificar, referencias solo a obras anteriores
  - Red arterial en orden continuo (281 → 165 pasos en el oeste); autopista cortada en los nudos de los ramales
  - Alta tensión y transformadores por distritos, en plano, pasos y diagnóstico
  - Metro con estación por línea, vía recta en andenes, curvas y cocheras; tranvía desde sus cocheras; paradas de ida y vuelta
  - Sitio: casas lejos de lo que contamina, «junto a la autopista» = junto a un enlace, servicios que faltan incluidos
  - Guía del .osm con casillas exactas y lista de lo que no va; paso 0 y casillas por obra
  - Barrios fundidos de tamaños distintos, avenida industrial de seis carriles directa a la autopista
  - Sin hacer: enderezar quiebros de 1 a 4 grados (se avisa de apagar encajes), tren de mercancías
- [x] Crítica externa, ronda 2, la última (13:57). 12 fallos; corregidos: orden de las centrales, botón derecho, área pegada, parcelas en parques, viviendas junto a autopista, reparación eléctrica, tendidos bajo avenidas, distancias al centro de la celda, impresión con calles rotuladas, frases honestas, hitos, capa de servicios, vacíos interiores, N-1 y aeropuerto con avenida
- [x] Comprobación final completa en verde y capturas en `capturas/` (14:02)

## Crecer paso a paso (segunda petición)
- [x] 12 mapas del juego base en `data/mapas.json`, relieve exacto opcional con el PNG que exporta el editor
- [x] Motor de fases: 45 fases en los 12 mapas y 110 en varios, 0 errores, pasos idénticos y textos al 100 %
- [x] Panel: elegir mapa, siguiente paso, automático, deshacer, fases anteriores, casillas, una partida guardada por mapa
- [x] Garantías en `npm run comprobar`: deshacer, guardar y seguir, calles sin repetir, bloqueo por hitos, lectura del PNG
- [x] Corregido por el camino: calles repetidas al reabrir, exceso de empleos en barrios de vivienda, tomas de agua que partían la trama

## Trazado orgánico y tráfico (tercera petición)
- [x] Medidor de tráfico y medida del trazado antiguo: 1-14 % del recorrido atascado a 65.000-114.000 hab., peor calle al 130-310 %
- [x] Red nueva por campo de direcciones, con paseos de borde, puentes y cruces en T; manzanas irregulares; glorietas
- [x] Fases nuevas: acceso a la autopista (paso elevado y cuatro ramales) y avenida de alivio elegida por ensayo
- [x] Mismo medidor, 12 mapas a 50.000-100.000 hab.: 0-3 % atascado, peor calle al 70-140 %; 0 errores, pasos idénticos y textos al 100 %
- [x] Corregido en el comprobador: glorietas anteriores que no cargaba y barrios sin calles propias
- Las partidas guardadas con el trazado antiguo se abren y siguen con él

## Reglas del juego (cuarta petición)
- [x] Botón Reiniciar mapa, con confirmación y recuperación
- [x] Investigación: WikiSkylines (1.7.0f1), diarios oficiales 2, 3, 4, 6 y 9, foros y guías. La wiki de Paradox rechaza lecturas automáticas y no se ha forzado
- [x] Electricidad: reparto por la red con 40 MW por calle y 80 por transformador; aerogeneradores, carbón, gas, geotérmica
- [x] Agua: acuíferos, corriente estimada, vertidos aguas abajo, sin charcas; basura con incineradora que da 40 MW
- [x] Nueve industrias especializadas con área de trabajo, almacenes, polígono técnico y viento
- [x] Capa de recursos con corrección a mano; panel de suministros
- [x] `reglas.js`: 0 incumplimientos en 12 mapas (45 y 60 fases) y en partidas de 70 a 105 fases; 6 de 6 infracciones provocadas detectadas

## Metrópoli completa y revisores (quinta petición)
- [x] Automático sin pausas: el cálculo va en otro hilo; 200 fases en unos 20 s
- [x] Entrada a distinto nivel, autopistas de dos calzadas con ramales de un carril, circunvalación con radio de 620 m y enlaces direccionales, puentes a otras orillas
- [x] Primera ronda de revisores: ingeniero de caminos 5,5; urbanista 5,5; experto en CS2 4,5
- [x] Sus exigencias, convertidas en mediciones (`src/check/urbanismo.js`): 20 a 25 de 24-25 cumplidas en los 12 mapas a 170-215 fases
- [x] Centro, densidad decreciente, renovación, barrios por etapas, paseos junto al agua, parques de equipamientos
- [x] Ensanches, segunda conexión, cierre de malla, glorietas por carga, autobuses por cobertura, carriles bici
- [x] Consumo real de luz y agua de cada edificio; nadie llega sin luz, agua ni desagüe en modo libre
- [x] Economía por fase, puntos de desarrollo, distritos y políticas

### Rondas de revisores
Cuatro revisores automáticos con papeles de experto (no son personas). Notas tal como las dieron:

| Revisor | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| Ingeniero de caminos | 5,5 | 7,7 | 8,0 | 8,5 | 8,7 | **8,8** |
| Construcción de ciudades | 5,5 | 7,2 | 7,2 | 8,1 | 7,7 | **8,3** |
| Cities: Skylines II | 4,5 | 6,4 | 6,9 | 7,5 | 7,8 | **8,0** |
| Uso e interfaz | - | 4,0 | 7,5 | 8,0 | 8,5 | **9,0** |

El objetivo era un 9 en los cuatro y solo se alcanza en uno. El experto en el juego descuenta 0,6 porque nada se ha probado dentro de Cities: Skylines II, y ha dicho que sin esa prueba no dará un 9.

Lo que piden para subir:
- Caminos: pasarelas en las ciudades partidas por la autopista, o calles de barrio más separadas en los ejes principales, y más cobertura de autobús en Barrier Island (76 %)
- Construcción de ciudades: menos barrios lejos del tejido, más orilla con barrio, más empleo en los núcleos secundarios, más vecinos cerca de un parque grande
- Juego: menos pasos en las primeras fases, empleo temprano en Great Highlands, tren antes en todos los mapas, y una prueba real de 20-30 fases

- [x] Ronda 2: red fija por partida para que parar y reabrir den la misma ciudad; guía de construcción; pasos guardados por fase
- [x] Ronda 3: propuestas por prioridad con memoria de lo que falla; el tren había desaparecido por un error del validador
- [x] Ronda 4: límites sobre el resultado de cada fase (cortes, atascos, empleo, cercanía a industria sucia); plano como estaba en cada fase
- [x] Ronda 5: comparador entre versiones (`tools/comparar.mjs`), vías de cocheras trazadas, ensanches que derriban lo que estorba, barrios en la orilla
- [x] Ronda 6: puente a la isla grande de Barrier Island recuperado, vía de cocheras en su orden, tope de vecinos por puente que se puede quitar
- [x] 0 reglas del juego rotas en los 12 mapas y los dos modos; 36 de 36 partidas reabiertas siguen igual

## Plan director (sexta petición)
Rama `plan-director`, un grupo de commits por etapa. Se sube a GitHub al terminar, como pidió el usuario el 23/12/2026. Los criterios son los de [OBJETIVO.md](OBJETIVO.md) y los mide `npm run meta`.

- [x] Etapa 1: comprobador independiente (`src/check/meta.js`) y fallos a propósito (`tools/meta-sabotaje.mjs`)
- [x] Etapa 2: suministros por delante, distancias de lo molesto, red eléctrica única, consumo de agua recalibrado
- [x] Etapa 3: plan director completo antes del primer paso (`director.js`)
- [x] Etapa 4: enlaces propios según la 3.1-IC, glorietas y puentes contra rodeos (`enlaces.js`, `red.js`)
- [x] Etapa 5: tren de borde a borde con estaciones en la línea (`tren5.js`)
- [x] Etapa 6: crecimiento que sigue el plan, con tráfico y dinero examinados en cada fase (`obra5.js`, `plan5.js`)
- [x] Etapa 7: pantalla del plan, cambios del jugador, automático hasta el final, deshacer también tras reabrir (`plan-ui.js`)

- [x] Etapa 9 (petición del 23/12/2026): menos obsesión por el tráfico fluido, circunvalaciones, autopistas que no mueren y accesos según la gente (`ronda5.js`, `red.js`, `obra5.js`)

### Lo que cambió con la petición del 23/12/2026
- **Atasco admitido: 10 % del recorrido en hora punta** (antes, 3 %). El plan se diseña para un 8,5 %. El usuario pidió ciudades menos fluidas y más densas; es el único límite que se ha relajado.
- **Las autopistas no mueren en la ciudad.** Si la del mapa acaba dentro, se prolonga hasta otra autopista, hasta otro final de autopista o de vuelta a la suya por el otro lado. Si pasa de largo, un arco rodea la ciudad y se une a ella en dos nudos en T. Los 12 mapas tienen una de las dos cosas.
- **De dónde sale la idea:** SE-30 de Sevilla (22 km, arco abierto), Z-40 de Zaragoza (33 km, un enlace cada 1,1 km), M-30 (32,5 km, a unos 5 km del centro), I-610 de Houston e I-465 de Indianápolis (allí solo I-65 e I-70 cruzan el centro). Los nuestros van a 2 km o más porque es lo que pide la norma 3.1-IC en este objetivo.
- **Los accesos van donde está la gente.** El plan se hace dos veces: la primera dice dónde se vivirá y trabajará; con eso se eligen los enlaces y se traza la red definitiva. Se comparan seis retículas y gana la que deja más enlaces útiles por los dos lados.
- **Más densidad.** Los anillos de alta densidad son más anchos y, cuando se acaba el suelo previsto, la ciudad crece hacia arriba junto a los centros y las estaciones mientras el tráfico lo admita.
- **Viajes con el exterior según el tamaño:** a partir de unos 60.000 vecinos, la parte que sale de la ciudad baja con la potencia 0,3 del tamaño. Es una estimación propia.
- **Distancia entre enlaces medida por la calzada**, como la norma, y no en línea recta. Entre una entrada y la salida siguiente junto a un nudo de autopistas, 1.200 m.
- **Fallo antiguo corregido:** el enlace de entrada estaba dos veces en la lista y deformaba las calles de alrededor en todos los mapas.
- **Las fotos son una referencia, no un plano que copiar** (lo aclaró el usuario): se busca una ciudad orgánica y realista.

### Lo que cambió con «ciudades orgánicas y realistas»
- **La ciudad nace junto a la entrada** y se extiende desde allí, en vez de empezar por el centro del plano.
- **Permisos de casilla por hitos.** Los permisos (3, 7, 12, 18, 25, 33, 42, 52…, hasta 432) son los de la wiki de la comunidad. Los vecinos de cada hito son una estimación propia: el juego los da por experiencia. Por eso el plan procura caber en ellos, pero acepta pasarse por poco antes que parar la ciudad.
- **El comienzo se ensaya varias veces.** Se prueban hasta cinco retículas y se queda la que compra menos casillas para la entrada, la luz y el agua.
- **Junto a la entrada, manzanas de 320 m justos,** que es lo que mide el frente de la estación. Antes, en Archipelago Haven solo uno de doce trazados admitía estación, y era el que menos suelo dejaba.
- **La ciudad crece hacia arriba.** Cuando se acaba el suelo previsto, se renuevan solares junto a los centros y las estaciones, sin romper la densidad decreciente ni pasar el límite de tráfico.
- **Cada fase se examina antes de aceptarla:** luz, agua, basura, servicios, empleo, tráfico, dinero y densidad. Si algo falla, se deshace entera y se prueba otra.
- **Fallo mío corregido:** al ensayar el comienzo, el deshacer no borraba nada y las calles de un ensayo quedaban debajo del siguiente.
- **Pruebas endurecidas:** `hitos` pasaba con una ciudad vacía y ahora exige que crezca. `meta` mira además la calle más cargada (175 % como mucho): la media de la ciudad escondía un sabotaje y una ronda de barrio al 197 %.
- **Modo automático:** guarda cada diez fases y al ocultar la página, y no se detiene con la ventana tapada. Antes, recargar a medias devolvía a la fase 0.
- **Corriente:** el reparto dependía del orden interno de las calles y daba un resultado al diseñar y otro al jugar.

### Revisores del plan director
Son agentes automáticos con papel de experto, no personas. Cada ronda usa revisores nuevos.

**Primera ronda (24-12-2026): los tres vieron fallos graves.** Notas entre 5 y 7,5.

| Fallo | Qué se hizo |
|---|---|
| Tomas de agua y desagües en lagunas cerradas de 6 y 7 ha | El motor nuevo no consultaba esa regla. Prohibido por debajo de 30 ha, con criterio propio en `meta` |
| Solo la línea 1 de metro llegaba a unas cocheras | Cada línea se une por túnel a la red o trae sus cocheras; como mucho cinco líneas por cochera |
| Tres ciudades sin cocheras de tren, que el juego exige para la estación | Se les da camino propio junto a la línea; la vía de unión va enterrada |
| Casi toda la ciudad colgada de un enlace (Waterway Pass, norte de Barrier Island) | Los nudos de la circunvalación se colocan sabiendo dónde vive la gente, los enlaces se reparten entre todos y ninguno sirve a más del 70 % |
| Windy Fjords sin universidad | Se busca otra manzana si no cabe en la prevista; exigida desde 120.000 vecinos |
| Radio y correos tarde, frase rota «se abre  para», nombres de polígono en barrios de viviendas, túnel largo sin explicar | Corregidos |
| Enlaces previstos que nunca se abrían | Un tramo sobrante de 2 m lo impedía; además, el diamante con ciudad a un solo lado pasa a trompeta |

Lo que queda de esa ronda, sin arreglar: la ciudad aprovecha poco la orilla, el campo son parcelas sueltas y no un cinturón, y las instrucciones siguen siendo largas.

**Segunda ronda (24-12-2026): otra vez los tres vieron un fallo grave cada uno.** Notas entre 5 y 7.

| Fallo | Qué se hizo |
|---|---|
| Las uniones de metro hacían horquillas de 0 a 10 m de radio | Vías nuevas con arcos de 110 m (`via-metro.js`); `meta` exige 90 m o más en toda la red |
| El tranvía no llegaba por vía a sus cocheras | Cada red pasa por la calle de unas cocheras; la obra lleva un paso propio para esa vía |
| El tren de Windy Fjords acababa en el mar | Se busca un borde en tierra firme. Mi primer arreglo lo mandaba a un islote y la prueba lo daba por bueno: ahora cuenta el suelo en 700 m a la redonda |
| Explotaciones forestales y solares vacíos entre barrios | Acaban como parque |
| Por hitos no se avisaba de las casillas de más ni de en qué se va el dinero | La explicación de la fase dice cuántas sobran, a qué hito esperar y qué es lo más caro |
| Estaciones antes que sus cocheras en las instrucciones | Primero las cocheras y un tramo de vía |

**Tercera ronda (24-12-2026): el ingeniero de caminos, sin fallos graves; urbanista y jugador vieron el mismo.** Notas entre 5 y 8.

| Fallo | Qué se hizo |
|---|---|
| Sweeping Plains acababa con 24 desagües sin depurar en una bahía habitada | La depuradora se busca más lejos antes de recurrir a desagües, y los que sobran se retiran. De 67 % sin tratar a 3 %; `meta` admite como mucho un 35 % |
| Puentes tendidos muchas fases antes de tener algo al otro lado | Esperan a que haya barrio en las dos orillas |
| Hospitales y escuelas superiores cortos al final | Se añaden según los vecinos |
| Una cochera de tranvía para cinco líneas | Una por cada tres líneas |

**Cuarta ronda (24-12-2026): el ingeniero de caminos y el urbanista, sin fallos graves; el jugador vio uno.**

| Fallo | Qué se hizo |
|---|---|
| En River Delta, tomas de agua por debajo de los desagües | El boceto cortaba el río en varios trozos y el motor los trataba como aguas distintas. Ahora los cortes de menos de 130 m se cierran, y `meta` sigue el recorrido del agua de cada desagüe hasta el mar |

**Peticiones del usuario sobre esa versión (24-12-2026).** Eran ciertas, y las que se pueden medir tienen ya su propia comprobación:

| Lo que viste | Causa | Qué se hizo |
|---|---|---|
| Parques y jardines seguidos | Todo suelo sobrante entre barrios acababa en parque. En Barrier Island había 15 pegados, 192 ha | Donde ya hay verde al lado va otra cosa. `meta` admite como mucho dos seguidos |
| Molinos junto a oficinas | El motor convertía en oficinas cualquier vivienda a menos de 500 m de un molino | Los molinos de los primeros años se retiran al llegar una central grande y su manzana pasa a ser un barrio; los que quedan van a 500 m o más |
| La ciudad para en 500.000-600.000 | El tamaño estaba fijo | Se elige al empezar, de 30.000 a llenar el mapa. Con metas pequeñas por hitos, Twin Mountain se quedaba en 0 vecinos: corregido |
| Pocas entradas desde la autopista | Solo se aceptaban enlaces en rectas perfectas de 650 m, y una vía de cocheras impedía la circunvalación por hitos | Enlaces en curva suave y semienlaces entre nudos juntos. Barrier Island pasa de 3 a 6, Sweeping Plains de 4 a 8 y Waterway Pass por hitos de 3 a 7 |
| Arterias que se disipan | La anchura se decidía tramo a tramo según la carga | Ejes continuos del enlace al centro y a otra salida, y ninguna avenida ancha acaba en una estrecha si puede seguir recta |
| Autopista que podría rodear la ciudad | Solo se probaba una circunvalación si no había ninguna otra autopista propia | Se prueba también un arco exterior y se queda si no empeora los accesos. Corral Riches lo gana (de 631.000 a 671.000 vecinos); en los demás no cabe con la norma o deja barrios sin enlace |

**Quinta ronda (24-12-2026): los tres, sin fallos graves.** Notas por mapa (Barrier Island, Windy Fjords, Waterway Pass): urbanista 7 · 6,5 · 6,5; ingeniero de caminos 6,5 · 7,5 · 7; jugador 7,5 · 7,5 · 8.

Entre medias se corrigieron las casillas de más de Waterway Pass (de 16 fases con hasta 39 a 5 fases con hasta 8), el plan avisa de mirar la corriente y el comprobador dice cuándo no puede medirla (antes daba 0 sin haber comprobado nada). Los tres volvieron a mirar la versión definitiva y mantuvieron el veredicto. Lo que señalaron y sigue pendiente:

- [ ] El sentido del río es una suposición. En Waterway Pass, si corre de norte a sur, las tomas quedarían por debajo de los desagües
- [ ] Barrier Island: la isla industrial cuelga de una sola avenida, y las dos mitades de la ciudad se unen por un puente además de la autopista
- [ ] Waterway Pass: la circunvalación este tiene un solo enlace en 10,5 km, y dos avenidas anchas acaban junto a ella justo donde faltan otros dos
- [ ] El aviso de la corriente sale solo en la fase 2; las depuradoras y las bombas grandes llegan después
- [ ] Windy Fjords: una toma en un brazo de agua cerrado, con un desagüe sin depurar en la boca
- [ ] La anchura de las avenidas aún cambia entre 4, 6 y 8 carriles cada pocas manzanas
- [ ] La ficha llama «diamante» a algunos semienlaces
- [ ] El tráfico es optimista: viajes cortos, poco tráfico exterior y mucho descuento por metro
- [ ] Windy Fjords: alguna manzana vacía en la ciudad terminada
- [ ] Orilla poco aprovechada y parques muy parecidos entre sí
- [ ] El tren acaba a unos 650 m del borde dibujado, en el límite comprable

**Medida del tráfico:** el reparto rápido podía cargar una calle de golpe (una misma calle salía al 340 %, 170 % o 113 % según las vueltas). Si una parece desbordada, se repite con 60 vueltas, donde ya no cambia. El límite es el mismo.

### Decisiones tomadas sin preguntar
- **Motor nuevo junto al anterior.** Las partidas guardadas siguen con el suyo (versión 4); las nuevas usan el plan director (versión 5). Las pruebas cubren los dos.
- **La ciudad se diseña entera en una copia y luego se repite.** Tarda entre 20 segundos y 4 minutos una vez, y a cambio cada paso es inmediato y se puede deshacer siempre.
- **El tamaño lo ponen las carreteras.** Si el tráfico previsto pasa del 8,5 %, primero se adelantan metro, tranvía o enlaces; si no basta, el plan se rehace más pequeño. Los mapas con una sola salida por autopista empiezan con un tope de 310.000 vecinos por salida.
- **Viajes con el exterior.** El medidor descuenta un 18 % si hay tren de viajeros, 15 % por mercancías en tren, 8 % por puerto de carga, 4 % por puerto de pasajeros y 5 % por avión. Es una estimación propia añadida en esta etapa: sin ella las ciudades mayores se atascarían en las salidas del mapa.
- **Agua por vecino:** de 2,6 a 1,5 m³ al mes, y de 1,4 a 0,8 por empleo, según una partida contada en Steam (unos 150.000 vecinos con seis bombas). No es un dato oficial.
- **Punto de partida de Barrier Island** en la isla, al final de la autopista, como dicen la descripción del mapa y tu captura.
- **Reparto eléctrico:** cada subestación da hasta 80 MW y entre todas no más de lo que producen las centrales. Antes la potencia se repartía a partes iguales, y añadir una subestación podía empeorar la red.
- **Glorietas:** los 75 m libres se miden hasta la siguiente calle con coches; las sendas de los parques no cuentan.
- **Criterio añadido:** ninguna fase puede exigir más de 36 meses de espera para juntar el dinero ni dejar a la ciudad con pérdidas al mes. No estaba en el objetivo; lo sumé al ver fases con 200 meses de espera.

## Pendiente
- [x] Ciudades como la Barrier Island de referencia: motor del plan director. Ver «Plan director (sexta petición)»
- [ ] **Ampliar la ciudad en una zona vacía** (pedido el 24/12/2026, aplazado hasta cerrar la base). Al llegar al objetivo, marcar en el mapa una parte sin construir y pedir qué va ahí, por ejemplo oficinas y torres, para seguir la partida. Idea de partida: guardar la zona y el programa en la partida, volver a diseñar (el diseño es determinista, así que las fases ya hechas salen iguales) y añadir detrás solo las fases nuevas
- [ ] **Construir el plan solo dentro del juego** (pedido el 24/12/2026). Después de cerrar la base: un mod propio que lea el plan y coloque calles, zonas y edificios. Primer paso propuesto: leer el relieve real y construir una sola fase, para ver si el plan aguanta en el juego. Sin investigar ni probar
- [ ] `src/core/red.js` tiene 2 líneas con otro fin de línea. Solo es estético
- [ ] Conector para hacer las calles dentro del juego: que las calles del plano se construyan en Cities: Skylines II sin trazarlas a mano. Su primera función podría ser leer el mapa real (ver PLAN.md, etapa 0). Sin empezar y sin decidir cómo (hoy la herramienta no toca el juego; lo más cercano es exportar el `.osm`)

## Flojo o sin probar
- El tope de 8.000 vecinos por puente es del motor anterior; el plan director no lo usa
- La orilla se aprovecha poco en varios mapas y algunos barrios quedan lejos de un parque grande
- Las 25 primeras fases por hitos piden entre 210 y 265 pasos
- Estimados: posición de recursos, viento y corriente; tamaño, coste y plantilla de los edificios de industria especializada; consumo eléctrico y de agua por habitante
- No incluye presas ni metro en superficie; la economía es una estimación
- El tráfico es un modelo propio sin contrastar con el juego
- Crecer: relieve, costas y autopistas aproximados; el PNG se ha probado con archivos generados aquí, no con uno exportado del juego
- Nada probado dentro de Cities: Skylines II (ni pasos, ni .osm, ni mapa de alturas)
- El simulador no ejecuta los 121 pasos de alta tensión, metro, tranvía y autobús, ni el arbolado
- La herramienta Fill se usa en manzanas de un solo tipo, pero no se ha confirmado en el juego cómo delimita el área; cada paso dice qué hacer si se sale
- Quiebros de 1 a 4 grados en avenidas
