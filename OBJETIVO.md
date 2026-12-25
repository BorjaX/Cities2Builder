Implementa completo PLAN.md (etapas 0 a 8) y no pares hasta que `npm run meta` salga en verde. Lee antes PLAN.md, SPEC.md y TASKS.md, y mira las fotos de `referencia/`: son una referencia de tamaño, orden y realismo, no un plano que copiar. La meta son ciudades orgánicas y realistas, tanto por su urbanismo como por las reglas y mecánicas del juego.

CÓMO TRABAJAR
- Rama nueva. Un commit local al cerrar cada etapa; y, cuando esté todo terminado, se sube a GitHub (petición del 23/12/2026). No subas `referencia/`.
- Crea primero `npm run meta`: mide todo lo de abajo en los 12 mapas, en modo libre y por hitos, en paralelo y sin usar código del generador para juzgarlo. Debe suspender con la ciudad actual y detectar fallos metidos a propósito.
- Motor nuevo junto al actual. Las partidas guardadas deben seguir abriéndose.
- Primero Barrier Island entera; después los otros once mapas.
- Tras cada etapa: pruebas, planos en PNG y mirarlos. Si algo se ve mal aunque pase, corrígelo y añade el criterio que faltaba.
- No me preguntes: decide y apúntalo en TASKS.md. Si falta el relieve real u otro dato mío, sigue con el boceto, márcalo como estimado y deja lista la entrada del dato real.

ESTÁ TERMINADO CUANDO, en todos los mapas y modos:
1. Construible: 0 errores del validador; cada obra se reconstruye idéntica desde sus pasos y los textos se localizan al 100 %.
2. Planificada: existe un plan director de la ciudad entera antes del primer paso y todo lo construido coincide con él.
3. Zonificación: industria pesada y puerto de carga a 1.500 m o más del centro principal; zona técnica a 600 m o más de viviendas; molinos a 500 m; cocheras a 250 m; casas sueltas en el 15 % o menos del suelo residencial; densidad decreciente desde cada centro; 0 barrios aislados. En todas las fases, no solo al final.
4. Crece: Barrier Island llega a 500.000 vecinos en modo libre. Los demás mapas ocupan al menos el 80 % del suelo útil de su plan. Nunca más de 8 fases seguidas sin ganar vecinos.
5. Suministros: sin cortes en ninguna fase; 1 o 2 tomas de agua para 30.000 vecinos; ningún molino en un barrio.
6. Carreteras: enlaces propios según la tabla 3.1-IC de PLAN.md, ninguno hacia el agua o sin uso; glorietas en todos los sitios previstos; como mucho un 10 % del recorrido atascado en hora punta (antes, 3 %: el usuario lo encontró «demasiado fluido» y vio que hacía ciudades menos densas). Las autopistas no mueren en la ciudad: la cruzan o la rodean y enlazan con otra. A partir de 60.000 vecinos hay circunvalación o prolongación, y los enlaces van donde hay más vecinos y empleos.
7. Tren: línea pasante de borde a borde, con todas las estaciones en la línea y ninguna vía muerta.
8. Jugable: caja sin números rojos, empleo del 90 % o más, servicios esenciales cubiertos, y cada fase explica qué construir y por qué.
9. Interfaz: probada en el navegador, sin errores en consola: ver el plan, cambiarlo, crecer en automático hasta el final, deshacer, guardar y recargar.
10. Realista: tres subagentes nuevos (urbanista, ingeniero de caminos y jugador experto de CS2) juzgan si la ciudad es orgánica, realista y jugable, con los diez puntos del apartado 3 de PLAN.md y las fotos solo como referencia, y ninguno encuentra fallos graves. Corrige y repite con revisores nuevos.
11. `npm run comprobar` completo en verde.

HONESTIDAD
- Prohibido bajar umbrales, borrar pruebas, tratar un mapa como caso especial o contar como hecho algo no ejecutado.
- Si un criterio resulta imposible, demuéstralo con datos tras tres enfoques distintos, anótalo en PLAN.md, deja la mejor versión y sigue con el resto. No lo des por cumplido.
- No digas que funciona en el juego: eso solo lo puedo probar yo.

AL ACABAR: enseña la salida de `npm run meta`, el antes y el después de Barrier Island, qué queda estimado o sin cumplir y qué debo probar en el juego. Actualiza README.md y TASKS.md.
