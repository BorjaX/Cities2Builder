# Planteamiento de desarrollo: ciudades como la de referencia

23-12-2026. Estado: hecho en la herramienta, salvo lo que depende de datos o pruebas dentro del juego (ver el apartado 8).

**Meta:** que la herramienta diseñe ciudades completas como la Barrier Island de 520.000 habitantes de las fotos, y que lo diseñado quepa de verdad en el juego.

## 1. Dónde estamos frente a la referencia

| Barrier Island | Referencia | Planificador hoy |
|---|---|---|
| Habitantes | 520.000 | Atascado en 81.000; en una prueba larga, 152.000 en 382 fases |
| Suelo urbano | unos 46 km² | 18 km² |
| Densidad bruta | unos 112 hab/ha | 84 hab/ha |
| Suelo que la red de avenidas llega a cubrir | todo el mapa | 28 km² |

Las cifras de la referencia salen de medir la foto cenital: son aproximadas. **Aunque se llenara todo lo que hoy cubre la red, no pasaría de unos 240.000 habitantes.** Hace falta más ciudad y mejor repartida, no solo más fases.

## 2. Qué falla y por qué

### 2.1 La ciudad deja de crecer
- Lo he reproducido: entre las fases 174 y 240 la ciudad se queda en unos 81.000 vecinos, como la tuya.
- De 79 intentos fallidos, 50 los rechaza una sola regla: no dejar a más de 8.000 vecinos tras un único enlace. Quedaban 19,6 km² útiles libres.
- Quitar esa regla no basta. Entonces los frenos son la contaminación junto a los barrios y los atascos, y a la fase 240 llega casi igual (82.700).
- **Causa de fondo:** el programa prueba barrio a barrio y descarta los que no encajan. No prevé que hacía falta un segundo puente antes de llenar la isla.

### 2.2 La proporción con el mapa
Son tres problemas distintos:
- **El terreno es un boceto.** Se dibujó a mano a partir de las imágenes de la wiki. Al superponerlo con la foto, la isla cae en su sitio y la escala general se desvía poco (alrededor de un 5 %, con incertidumbre). Pero la costa se separa cientos de metros en varios puntos. Una parte es terreno que el autor ganó al mar.
- **El relieve es demasiado llano.** En 10 de los 12 mapas el boceto tiene más suelo edificable que el publicado: Twin Mountain, 58 % frente a 39 %; Mountain Village, 49 % frente a 21 %. La ciudad se planifica donde en el juego hay montaña.
- **El molino grande ocupa 15 × 15 celdas aquí y 3 × 3 en otra guía de medidas.** Es 25 veces más superficie. De los edificios que he podido cotejar, los demás coinciden o se desvían una celda. Falta confirmar en el juego cuál de las dos es la buena.

### 2.3 La industria dentro de la ciudad
- La primera zona industrial se busca a 800 m de la entrada, que es donde nace el centro ([crecer.js:76](src/core/crecer.js:76)). Luego la ciudad crece alrededor y nada se traslada.
- En la prueba larga de Barrier Island quedan 18 instalaciones pesadas a menos de 2 km del centro. El vertedero está a 740 m y una central de carbón a 689 m.

### 2.4 La zonificación
- Las casas sueltas ocupan el 35 % del suelo parcelado y alojan al 4 % de los vecinos. La vivienda de alta densidad ocupa 4 hectáreas de 624.
- Los barrios salen como manchas sueltas de un tipo cada una, sin formar un centro, un frente marítimo ni una periferia.

### 2.5 El tren
- Los datos de los mapas solo guardan autopistas. **El programa no sabe por dónde pasa la vía del mapa.**
- Cada terminal traza su propia vía hasta el borde y muere en la estación ([crecer.js:193](src/core/crecer.js:193)). Por eso ves dos líneas paralelas que no llevan a ninguna parte.

### 2.6 Enlaces, glorietas, suministros y sitio de los edificios
Medido esta mañana en los 12 mapas:
- Un único modelo de enlace para todos los casos: 32 accesos, 18 sin nada construido a ningún lado.
- Glorietas en el 5 % de los cruces y en 2 de 40 finales de salida.
- 5 o 6 bombas de agua para unos 30.000 vecinos, con un consumo inflado.
- Molinos a 89 m de las casas, puestos a propósito donde falta corriente. Cocheras de tranvía a 117 m.

## 3. Lo que enseña la ciudad de referencia

1. **Primero el territorio.** Cada pieza del mapa tiene un papel: isla central densa, isla de playa, frente continental, campo y bosque.
2. **La industria va en los extremos y junto al agua**, con su puerto y su tren. Parques y vías la separan de las casas.
3. **Lo más sucio, aparte:** una planta en su propio islote y las canteras en una esquina, entre bosque.
4. **El aeropuerto, en el borde de la isla que da al mar abierto.**
5. **Varios centros altos**, no uno: racimos de torres en la bahía, unidos por ejes, con densidad media alrededor y casas bajas detrás.
6. **La autopista rodea.** Va por detrás de la ciudad, con una franja verde, y separa lo urbano del campo.
7. **Varios puentes** entre la isla y el continente, repartidos.
8. **El campo es grande y continuo**, no parcelas sueltas. Los molinos están ahí.
9. **Barrios con trazado propio:** cuadrícula en el llano, calles curvas en las laderas y paseo en la orilla.
10. **Los límites son claros:** la ciudad acaba en una vía, un parque o el agua.

## 4. Etapas

### Etapa 0. Mapa verdadero y medidas
- Usar el **relieve real** exportado del editor del juego. La herramienta ya admite ese PNG; pasa a ser el camino recomendado. Con el boceto avisará de que el plano es orientativo.
- Añadir lo que falta: vías de tren, trazado exacto de autopistas, líneas eléctricas, nivel del agua y casillas. Primero, marcándolo sobre el relieve real. Después, con el conector del juego, cuya primera función sería **leer el mapa**, antes de construir calles.
- Revisar las medidas de todos los edificios con dos fuentes y señalar las que no coincidan.
- **Hecho cuando** la costa y las autopistas coinciden con el juego con menos de 16 m de error (dos celdas) en Barrier Island.

### Etapa 1. Comprobaciones que detecten estos fallos
- Industria cerca del centro, barrios aislados, vías que mueren en una estación, enlaces sin uso, fases sin crecer, edificios molestos junto a casas y suministros de más.
- **Hecho cuando** la ciudad de hoy suspende en todo lo anterior.

### Etapa 2. Suministros y sitio de cada edificio
- Consumos de agua y luz ajustados con una partida real. Una bomba grande o ampliada antes que varias pequeñas.
- Si una calle va llena de corriente: transformador o línea nueva, nunca un molino.
- Tabla única con zona, distancia a viviendas y tipo de calle de cada edificio: parque eólico en el campo, zona técnica, zona logística para cocheras y servicios de barrio dentro del barrio.
- **Hecho cuando** 30.000 vecinos funcionan con 1 o 2 tomas de agua y ningún edificio molesto incumple su distancia en ninguna fase.

### Etapa 3. Plan director (el cambio principal)
La ciudad entera se diseña antes del primer paso, para la población final que elijas:
1. **Papeles del territorio:** cada pieza del mapa recibe uno, según agua, relieve, viento, recursos y autopista.
2. **Grandes piezas fijas:** puertos, aeropuerto, zona industrial, zona técnica, parque eólico, campo y corredores de autopista y tren.
3. **Centros:** uno principal y varios secundarios, separados y unidos por ejes.
4. **Densidad por anillos** alrededor de cada centro, más un frente marítimo.
5. **Barrios completos** con colegio, tiendas, parque y parada. Cada uno elige el trazado según su terreno.
6. **Bordes:** franja verde entre vivienda e industria o autopista.
7. **Puentes y segundas conexiones** previstos antes de llenar cada isla.
8. **Examen:** tráfico, empleo, suministros y contaminación de la ciudad terminada. Se comparan varias propuestas y se queda la mejor.

La red de avenidas deja de limitarse al entorno de la entrada y cubre todo el suelo útil.

**Reglas de zonificación propuestas** (criterio mío, para ajustar contigo):

| Zona | Dónde |
|---|---|
| Industria y puerto de carga | En un extremo, a sotavento, a 1.500 m o más del centro principal, con autopista y tren |
| Zona técnica (centrales, basura, depuradora) | Tras la industria; a 600 m o más de viviendas |
| Oficinas y comercio denso | Centros, sobre los ejes |
| Vivienda alta y mixta | Primer anillo y frente marítimo |
| Vivienda media | Segundo anillo; la mayor parte de la población |
| Casas sueltas | Borde exterior; como mucho el 15 % del suelo residencial |

- **Hecho cuando** Barrier Island tiene plan para 500.000 habitantes, no hay industria a menos de 1.500 m del centro y todas las reglas se cumplen en los 12 mapas.

### Etapa 4. Carreteras y enlaces propios
Ningún enlace prefabricado: cada uno se calcula para su sitio y se construye con calzadas y ramales normales, paso a paso.

| Caso | Enlace |
|---|---|
| Ciudad a los dos lados | Diamante con dos glorietas |
| Ciudad a un solo lado | Trompeta |
| Mucho tráfico en un giro | Trébol parcial |
| Autopista con autopista | Enlace en T o cruz con ramales semidirectos |
| Dos enlaces demasiado juntos | Vía colectora paralela |

Medidas de la **Norma 3.1-IC Trazado** (Orden FOM/273/2016), leídas del BOE:

| Elemento | Valor |
|---|---|
| Distancia entre enlaces | 2 km o más en tramo urbano y periurbano; 6 km en interurbano |
| Entrada y salida siguiente | 1.200 m o más |
| Entre dos salidas, o entre dos entradas | 1.000 m o más |
| Salida y entrada siguiente | 250 m; 125 m dentro del mismo enlace |
| Radio mínimo de la curva | 50 m a 40 km/h, 85 a 50, 130 a 60, 265 a 80 |
| Velocidad mínima de los ramales | De 40 a 80 km/h según el tipo; los lazos, los más lentos |
| Salidas y entradas con carril de cambio de velocidad | Siempre por la derecha |
| Calle más cercana a una glorieta | 75, 125 o 250 m según la velocidad |
| Diámetro exterior de glorieta de un carril | De 30 a 40 m en ciudad |
| Diámetro exterior de glorieta de dos carriles | De 45 a 55 m en ciudad |

Hoy la herramienta admite enlaces a 1.500 m entre centros, menos de lo que pide la norma.

- Glorietas al final de las salidas, en los cruces de avenidas y en las entradas de barrio. Su sitio se reserva en el plan director. Con tranvía o mucho tráfico, semáforos.
- La autopista rodea la ciudad; un enlace solo se abre junto con la zona a la que sirve.
- **Hecho cuando** todos los enlaces cumplen la tabla, ninguno da al agua o a la nada, y el tráfico cabe (como mucho un 10 % atascado en hora punta; antes, 3 %, relajado a petición del usuario).
- **Circunvalación y prolongaciones** (añadido el 23/12/2026): ninguna autopista muere en la ciudad. La que acababa dentro sigue hasta otra autopista; donde pasa de largo, un arco de 6 a 12 km rodea la ciudad y se une a ella en dos nudos en T.

### Etapa 5. Tren con continuidad
- **Línea pasante:** entra por un borde del mapa y sale por otro, o se une por los dos lados a la vía que ya trae el mapa.
- Las estaciones están **en la línea**, con vía por ambos lados. Ninguna queda al final de una vía muerta.
- Un solo corredor junto a la autopista, sin partir barrios. Los cruces con calles, a distinto nivel.
- Mercancías en un ramal hacia el puerto y la industria, conectado por sus dos extremos si cabe.
- Cocheras junto a la línea, en la zona logística.
- Con más población, segunda estación e intercambiador con metro y tranvía.
- **Hecho cuando** un tren puede recorrer la línea de borde a borde pasando por todas las estaciones, en los 12 mapas.

### Etapa 6. Crecer siguiendo el plan
- `crecer.js` deja de buscar sitio y ejecuta las etapas del plan director. Cada barrio se termina antes de abrir el siguiente.
- El puente, el enlace o la central se construyen **antes** de que hagan falta.
- La ciudad solo termina al llegar a la población elegida o al completar el plan. Si algo la frena, dice qué es y cómo resolverlo.
- **Hecho cuando** ningún mapa pasa más de 8 fases seguidas sin ganar vecinos y Barrier Island llega a 500.000.

### Etapa 7. Verlo y cambiarlo
- Pantalla con el plan director antes del primer paso: aceptar, pedir otro o mover piezas.
- Capa con lo previsto en gris y lo construido en color.
- Las partidas guardadas siguen con el motor actual.

### Etapa 8. Comparar con la referencia y probar en el juego
- Poner lado a lado el plano generado y la foto, y revisar los diez puntos del apartado 3.
- `npm run comprobar` completo en los 12 mapas y en los dos modos.
- Construir en el juego un barrio, un enlace y una estación. Es la única prueba que confirma medidas y encajes.

## 5. Orden

0 → 1 → 2 → 3 → 4 y 5 → 6 → 7 → 8.

La etapa 0 va primero porque, con un terreno equivocado, todo lo demás se diseñaría en el sitio equivocado. Las etapas 0 a 3 se harán primero solo en **Barrier Island**, que es donde tenemos con qué comparar. Después, los otros once mapas.

## 6. Lo que no sé

- La Norma 3.1-IC da medidas, pero no dice qué tipo de enlace elegir. Eso está en la *Guía de nudos viarios*, que no he podido abrir. La tabla de casos es criterio mío.
- No sé si el juego permite todos esos radios y ramales. Hay que probarlo.
- No he encontrado publicado el consumo de agua por vecino.
- El motivo por el que tu partida concreta se paró lo deduzco de mi copia, no de tu archivo.
- 500.000 habitantes es un objetivo. Puede que algunos mapas, como Archipelago Haven, no lo admitan: hoy se para en 29.000.

## 7. Lo que necesito de ti

1. **El relieve de Barrier Island:** en el editor del juego, abre el mapa y exporta el mapa de alturas (PNG).
2. **Una captura cenital** de Barrier Island sin construir, con las casillas visibles, donde se vean las vías del tren.
3. De una partida tuya: habitantes, consumo de agua y de luz, y número de bombas.
4. El tamaño en celdas del aerogenerador grande en el juego.

## 8. Estado de cada etapa (24-12-2026)

| Etapa | Estado | Falta |
|---|---|---|
| 0. Mapa verdadero | **No cumplida** | El criterio pide menos de 16 m de error con el juego en Barrier Island. Sin tu PNG del relieve no se puede medir: se usa el boceto, con unos 70 m de margen. La entrada del dato real está lista |
| 1. Comprobaciones | Hecha | `npm run meta` y 60 fallos a propósito, todos detectados |
| 2. Suministros | Hecha | El consumo por vecino es una estimación |
| 3. Plan director | Hecha | |
| 4. Carreteras y enlaces | Hecha | Diamante, trompeta, semienlace y nudo en T. **No hay trébol parcial ni vía colectora**: la separación de 2 km entre enlaces los ha hecho innecesarios |
| 5. Tren | Hecha | Por hitos, la terminal de carga y la segunda estación solo se construyen si caben en los permisos de casilla del momento |
| 6. Crecer siguiendo el plan | Hecha | |
| 7. Verlo y cambiarlo | Hecha | |
| 8. Comparar y probar en el juego | A medias | Comparada con las fotos por revisores automáticos. **Nada se ha probado dentro del juego** |

Criterios añadidos después de escribir este plan: espera máxima de 36 meses por fase, entrada y salida a 1.200 m junto a un nudo, acceso a menos de 5 km para el 65 % de la gente, autopistas que no mueren, ninguna calle por encima del 175 % de su capacidad, cocheras unidas a todas las líneas, curvas de metro de 90 m o más, menos del 35 % de aguas sin depurar, desagües aguas abajo de las tomas, como mucho dos parques seguidos, molinos a 500 m o más de la ciudad cuando ya hay una central grande, avenidas anchas que no se cortan y enlaces con avenida ancha hasta un centro u otra salida.
