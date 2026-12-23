# Planificador de ciudades para Cities: Skylines II

## Qué quiero

Una herramienta web, en español, que genere el plano de una ciudad gigante y realista que yo pueda construir después, tal cual, en Cities: Skylines II (CS2). Navego por el plano, pido zonas nuevas ("quiero una zona de oficinas aquí"), la herramienta las diseña con las reglas del juego y me enseña paso a paso cómo construirlas con las herramientas del propio juego.

Lo que decide si sirve: que coja una zona cualquiera del plano, siga sus pasos en CS2 y me salga lo mismo.

## Mi partida (edita esto antes de lanzar)

* Versión del juego: 1.7.0f1 (2 de diciembre de 2026), PC
* DLC: ninguno, solo juego base
* Tamaño objetivo: 500.000 habitantes
* Todo desbloqueado: sí (la herramienta debe permitir también el modo por hitos)
* Se conduce por la derecha, tema europeo
* Mapa: inventa un terreno creíble con río y costa. Debe poder cargarse también mi propio mapa de alturas

## Qué tiene que hacer, por orden de prioridad

1. **Plano navegable.** La ciudad completa ya generada al abrir. Zoom continuo desde el mapa entero hasta la celda de 8 m, buscador, minimapa y capas: carreteras, zonas, servicios, transporte público, agua y electricidad, contaminación y ruido.
2. **Autogenerar zonas.** Dibujo un área o hago clic, elijo tipo (oficinas, residencial por densidad, mixta, comercial, industrial, campus, parque...), tamaño y estilo de trazado, y genera calles, parcelas y servicios conectados a lo existente. Me ofrece tres variantes distintas y me dice en qué se diferencian. También entiende una frase corta en español, como "zona de oficinas para 5.000 empleos junto a la autopista", sin usar ninguna API externa.
3. **Cómo se construye.** Cada zona tiene un reproductor paso a paso, animado sobre el plano. Cada paso indica menú, herramienta, modo, ajustes de encaje, elevación, dónde va cada clic, longitud en metros y en celdas, y coste. Por ejemplo: "Carreteras pequeñas > Two-Lane Road > modo Cuadrícula; clic 1 en A, clic 2 a 224 m, clic 3 a 336 m". El orden debe ser el que funciona en el juego. Los pasos se pueden marcar como hechos e imprimir.
4. **Ciudadanos y diagnóstico.** Un panel que calcule si la ciudad cumple lo que piden los ciudadanos: vivienda y empleo equilibrados también por nivel educativo, electricidad, agua, alcantarillado, basura, sanidad, servicios funerarios, colegios, policía, bomberos, correo, internet, ocio, comercio, ruido y contaminación. Cada problema se ve en el plano, explica la causa y propone un arreglo que se aplica con un botón.
5. **Edición.** Mover, borrar y pintar carreteras y zonas a mano, con las mismas reglas. Deshacer y rehacer, guardar y cargar en un archivo.
6. **Llevarlo al juego.**

   * PNG cuadrado, con fondo transparente opcional, que cubra exactamente el área jugable, centrado y con el norte arriba, para usarlo con un mod de superposición de imagen.
   * Archivo `.osm` compatible con el mod OSM Importer (github.com/digiphreniac/cs2-osm-importer). Su documentación no explica cómo centra, escala ni traduce las etiquetas: léelo en su código fuente antes de exportar.
   * Lista de construcción con costes.
7. **Vista 3D** sencilla de volúmenes para la zona seleccionada. Solo si lo anterior está bien.

## Reglas del juego que ya he investigado

Compruébalas antes de usarlas. Las marcadas con (?) vienen de fuentes antiguas o de la comunidad.

**Mapa**

* Área jugable de unos 14.336 x 14.336 m, en 23 x 23 casillas, de las que se pueden comprar 441. Se empieza con 9.

**Celdas y zonas**

* Celda de 8 x 8 m. Las celdas nacen de la carretera, hasta 6 de profundidad por lado. Sin carretera no hay zona, y las autopistas no permiten zonificar.
* Parcelas, en ancho (a lo largo de la calle) x fondo (?):

  * Residencial de baja densidad: de 2x2 a 4x6
  * Casas adosadas de densidad media: de 1x2 a 1x6
  * Residencial media, mixta, alta y de renta baja: de 2x2 a 6x6
  * Comercio de baja densidad: de 2x2 a 5x6. De alta densidad: de 2x2 a 6x6
  * Oficinas de baja y alta densidad: de 2x2 a 6x6
  * Industria manufacturera: de 2x2 a 6x6
* Herramientas de zona: Rellenar, Marco y Pintar. El botón derecho borra.
* Los edificios suben del nivel 1 al 5. El juego elige qué edificio aparece: la herramienta garantiza la parcela, no el modelo, y debe decirlo.

**Carreteras**

* Anchos (?): 8 m las mínimas (callejón, grava), 16 m las pequeñas, 24 m las medianas, 32 m las grandes. Confirma las excepciones: autopistas, asimétricas, peatonales, con aparcamiento y de ocho carriles.
* Dos calles paralelas con la manzana totalmente zonificada dejan 12 celdas (96 m) entre bordes. De eje a eje son 96 m más el ancho de la calle: 112 m con calles de 16 m.
* Referencias por km (carriles, velocidad, coste):

  * Alley: 2, 30 km/h, 3.000
  * Two-Lane Road: 2, 40 km/h, 4.000
  * Four-Lane Road: 4, 50 km/h, 5.500
  * Six-Lane Road: 6, 50 km/h, 7.000
  * Six-Lane Divided Road: 6, 60 km/h, 7.000
  * Eight-Lane Divided Road: 8, 60 km/h, 8.500
  * Two-Lane One-Way Highway: 2, 120 km/h, 2.000
  * Three-Lane One-Way Highway: 3, 120 km/h, 3.000
* Modos: Recta, Curva simple, Curva compleja, Continua, Cuadrícula (tres clics: esquina, ancho, largo) y Reemplazar. Modo paralelo con separación de 0,25 a 12 celdas.
* Encajes: geometría existente, longitud de celda (cada 8 m), 90°, lados de edificios, líneas guía y cuadrícula de zonas.
* Elevación en pasos de 1,25, 2,5, 5 o 10 m. Rotondas pequeña, mediana, grande y muy grande.
* Las calles urbanas llevan agua, alcantarillado y electricidad. Las autopistas no.
* Más tráfico significa más ruido: separa las viviendas de las vías grandes y de la industria.

**Servicios** (tamaño en celdas, coste, capacidad)

* Small Elementary School: 9x6, 40.000, 400 alumnos
* Elementary School: 18x8, 100.000, 1.000
* High School: 22x16, 300.000, 800
* College: 22x16, 750.000, 10.000
* University: 40x28, 1.500.000, 15.000
* Saca el resto de cs2.paradoxwikis.com/Service\_buildings. Es una página muy larga: léela por partes hasta el final.

**Cambios del parche 1.7** que afectan al diseño

* Los edificios de ocio tienen aforo y atractivo (Appeal), y los ciudadanos evitan los llenos.
* Parques se desbloquea en el hito 2.
* Los caminos peatonales y ciclistas están ahora en el menú de Carreteras.
* Una parada de transporte bloquea que se conecte una calle en ese punto.

## Fuentes y honestidad de los datos

* Guarda todos los datos del juego en un archivo aparte, cada uno con su fuente, la versión en que se verificó y un estado: verificado, comunidad o estimado.
* La interfaz muestra ese estado. Si no encuentras un dato, estímalo y márcalo como estimado. No lo presentes como real.
* El diagnóstico es una aproximación, no el simulador del juego. Dilo en la interfaz.
* Usa los nombres del juego en inglés, con la traducción al lado.
* No copies iconos, texturas ni modelos del juego: dibuja los tuyos.

## Cómo debe verse

Como un plano de urbanismo profesional: limpio, preciso y agradable de recorrer. La ciudad tiene que parecer real, no un tablero: jerarquía clara de autopista, arterias, colectoras y calles locales; un centro denso; barrios con carácter y trazados distintos; calles que se adaptan al río, la costa y las pendientes; industria apartada y bien conectada. Debe moverse con fluidez en un portátil normal con la ciudad entera cargada.

## Cómo lo voy a juzgar

1. **Construible:** ninguna parcela sin calle, solapada, fuera de rango o fuera del mapa. Ninguna calle suelta. Longitudes que encajen con las celdas donde el trazado es recto.
2. **Pasos exactos:** si se ejecutan los pasos de una zona desde cero, el resultado es idéntico al del plano.
3. **Ciudad que funciona:** el diagnóstico de la ciudad inicial no tiene problemas graves.
4. **Realismo y claridad** del plano a cualquier nivel de zoom.
5. **Facilidad:** alguien que no ha leído nada crea una zona de oficinas en menos de un minuto.

## Cómo comprobarlo

* Escribe un validador independiente del generador que revise el punto 1. Pásalo a la ciudad completa y a 200 zonas generadas al azar, de todos los tipos.
* Escribe un simulador de los pasos que reconstruya cada zona solo a partir de sus instrucciones y la compare con el plano.
* Usa la herramienta en un navegador real: crea una zona de oficinas, recorre sus pasos, provoca un problema, arréglalo, exporta y vuelve a cargar. Haz capturas a varios niveles de zoom, míralas y corrige lo que peor se vea.
* Cuando esté terminado, pide a un subagente nuevo, que no haya participado, que lo critique como un jugador experto de CS2 muy exigente. Corrige y repite. Máximo dos rondas.

## Cómo trabajar

* Antes de empezar, dime en un par de frases qué piensas hacer. Avísame brevemente al empezar cada parte grande o si cambias de plan.
* Consigue pronto una versión sencilla que funcione de principio a fin, con un solo barrio. Después amplía, y dedica la mayor parte del tiempo a mirar el resultado y mejorarlo.
* Tú decides la tecnología y la arquitectura. Debe arrancar con un solo comando, sin cuentas ni claves.
* Apunta el progreso en TASKS.md.
* Intenta terminar en unas 3 horas. Mira la hora con `date` al empezar y de vez en cuando. Nadie va a responder preguntas: decide y anota la decisión.
* Al acabar, dime cómo se abre, qué datos son estimados y qué sigue flojo o sin probar.

