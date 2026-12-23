// Recetas de cada tipo de zona y descripción de los estilos de trazado.
export const ESTILOS = {
  organico: { es: 'Orgánico', d: 'manzanas irregulares, calles algo curvas y cruces en T' },
  reticula: { es: 'Cuadrícula', d: 'manzanas cuadradas de 12 x 12 celdas; se traza con el modo Cuadrícula' },
  alargada: { es: 'Manzanas largas', d: 'manzanas alargadas con pocas travesías: menos cruces y más frente útil' },
  trabado: { es: 'Trabado', d: 'travesías alternas en T, que frenan el tráfico de paso' },
  ondulado: { es: 'Ondulado', d: 'calles que quiebran suavemente, con aire de barrio y no de tablero' },
  lazos: { es: 'Lazos', d: 'calles en lazo con remates curvos, tranquilas y sin tráfico de paso' },
  plaza: { es: 'Ensanche con plaza', d: 'cuadrícula abierta alrededor de una plaza o parque central' },
  super: { es: 'Supermanzana', d: 'anillo de tráfico y calles interiores peatonales' },
  casco: { es: 'Casco irregular', d: 'manzanas menudas y desiguales, como un centro histórico' },
  poligono: { es: 'Polígono', d: 'manzanas muy largas y calles anchas para camiones' },
  campus: { es: 'Campus', d: 'grandes piezas verdes cosidas por sendas' } };
const T = (es, o) => ({ es, local: 'calle', espina: null, verde: .06, frente: {}, serv: [], ...o });
export const TIPOS = {
  oficinas: T('Oficinas', { mez: { oa: .8, ob: .2 }, esp: 'ca', frente: { def: 'oa' }, estilos: ['reticula', 'plaza', 'alargada', 'super', 'ondulado'], espina: 'media', verde: .08, parques: ['p_negocios', 'p_plaza_s', 'p_terraza'] }),
  oficinas_baja: T('Parque de oficinas', { mez: { ob: .85, oa: .15 }, esp: 'cb', frente: { def: 'ob' }, estilos: ['ondulado', 'alargada', 'plaza', 'trabado'], verde: .14, parques: ['p_negocios', 'p_setos', 'p_anillo'] }),
  res_baja: T('Residencial de baja densidad', { mez: { rb: 1 }, esp: 'rb', frente: { def: 'rb', media: 'cb', grande: 'cb', bulevar: 'cb' }, estilos: ['lazos', 'ondulado', 'trabado', 'alargada'], verde: .07, parques: ['p_juegos', 'p_pequeno', 'p_perros', 'd_tenis'] }),
  res_periferia: T('Casas y adosadas', { mez: { rb: .62, ra: .38 }, esp: 'rb', frente: { def: 'rb', media: { ra: .6, cb: .4 }, grande: { ra: .5, cb: .5 }, bulevar: { cb: .6, ob: .4 } }, estilos: ['lazos', 'ondulado', 'alargada', 'trabado'], verde: .08, parques: ['p_juegos', 'p_pequeno', 'p_perros', 'p_plaza_s'] }),
  res_adosada: T('Casas adosadas', { mez: { ra: 1 }, esp: 'ra', frente: { def: 'ra', media: { cb: .6, ob: .4 }, grande: { ob: .6, cb: .4 }, bulevar: 'ob' }, estilos: ['alargada', 'trabado', 'lazos', 'ondulado'], verde: .08, parques: ['p_juegos', 'p_pequeno', 'd_basket', 'p_plaza_s'] }),
  res_media: T('Residencial de densidad media', { mez: { rm: .86, rx: .14 }, esp: 'rx', frente: { def: 'rm', media: { rx: .52, cb: .3, ob: .18 }, grande: { ob: .6, ca: .4 }, bulevar: { ob: .7, ca: .3 } }, estilos: ['alargada', 'plaza', 'trabado', 'reticula', 'ondulado'], verde: .1, parques: ['p_plaza_s', 'p_juegos', 'p_anillo', 'd_basket'] }),
  res_alta: T('Residencial de alta densidad', { mez: { rh: .24, rx: .4, rm: .36 }, esp: 'rx', frente: { def: 'rx', media: { rx: .5, ca: .25, ob: .25 }, grande: { ca: .5, ob: .5 }, bulevar: { ca: .5, ob: .5 } }, estilos: ['reticula', 'super', 'plaza', 'alargada'], espina: 'media', verde: .13, parques: ['p_plaza_s', 'p_terraza', 'd_skate', 'p_juegos'] }),
  res_asequible: T('Vivienda asequible', { mez: { rr: .22, rm: .58, ra: .2 }, esp: 'cb', frente: { def: 'rr', media: 'cb', grande: 'cb', bulevar: 'cb' }, estilos: ['alargada', 'super', 'reticula'], verde: .13, parques: ['p_juegos', 'd_basket', 'd_skate', 'p_plaza_s'] }),
  mixta: T('Mixta', { mez: { rx: .66, rh: .14, rm: .06, ob: .14 }, esp: 'ca', frente: { def: { rx: .85, cb: .15 }, media: { rx: .66, ob: .2, ca: .14 }, grande: { ca: .4, ob: .6 }, bulevar: { ob: .6, oa: .2, ca: .2 } }, estilos: ['plaza', 'reticula', 'super', 'trabado'], espina: 'media', verde: .09, parques: ['p_plaza_s', 'p_terraza', 'p_juegos'] }),
  comercial: T('Comercial', { mez: { ca: .75, cb: .15, ob: .1 }, esp: 'ca', frente: { def: 'ca' }, estilos: ['reticula', 'super', 'plaza', 'alargada'], espina: 'media', verde: .06, parques: ['p_plaza_s', 'p_terraza'] }),
  comercial_baja: T('Comercio de barrio', { mez: { cb: 1 }, esp: 'cb', frente: { def: 'cb' }, estilos: ['alargada', 'reticula', 'trabado'], verde: .06, parques: ['p_plaza_s', 'p_bolsillo'] }),
  industrial: T('Industrial', { mez: { in: 1 }, esp: 'in', frente: { def: 'in', bulevar: 'ob', grande: 'in' }, estilos: ['poligono', 'alargada', 'reticula'], local: 'calle', espina: 'media', verde: 0, parques: [] }),
  campus: T('Campus', { mez: { ob: .55, rm: .45 }, esp: 'ob', frente: { def: 'ob', media: 'rx' }, estilos: ['campus', 'plaza', 'super'], verde: .22, parques: ['p_sinuoso', 'p_setos', 'd_futbol', 'p_plaza_s'], serv: ['college'] }),
  parque: T('Parque', { mez: {}, esp: null, frente: { def: null }, estilos: ['campus', 'super', 'reticula'], local: 'senda', verde: 1, parques: ['p_sinuoso', 'p_urbano', 'p_multi', 'p_plaza', 'p_camping', 'd_gim', 'p_setos', 'p_terraza', 'd_futbol', 'd_piscina', 'p_juegos', 'd_tenis', 'p_anillo'] }),
  recinto: T('Gran equipamiento', { mez: {}, esp: null, frente: { def: null }, estilos: ['campus'], verde: 0, parques: [] }),
  equip: T('Parque de equipamientos', { mez: {}, esp: null, frente: { def: null }, estilos: ['campus'], verde: 0, parques: [] }),
  servicios: T('Servicios técnicos', { mez: {}, esp: null, frente: { def: null }, estilos: ['campus'], verde: 0, parques: [] }),
  casco: T('Casco antiguo', { mez: { rx: .62, rm: .2, cb: .18 }, esp: 'cb', frente: { def: 'rx' }, estilos: ['casco', 'super', 'reticula'], verde: .07, parques: ['p_plaza_s', 'p_bolsillo', 'p_anillo'], localAlt: 'peatonal' }) };
export const ANCHOS = { rb: { 2: .2, 3: .45, 4: .35 }, ra: { 1: 1 }, rm: { 3: .3, 4: .35, 5: .2, 6: .15 }, rx: { 3: .25, 4: .35, 5: .2, 6: .2 }, rr: { 4: .4, 5: .2, 6: .4 }, rh: { 4: .35, 5: .2, 6: .45 }, cb: { 2: .15, 3: .35, 4: .3, 5: .2 }, ca: { 4: .35, 5: .25, 6: .4 }, ob: { 3: .3, 4: .4, 5: .15, 6: .15 }, oa: { 4: .4, 5: .2, 6: .4 }, in: { 4: .25, 5: .25, 6: .5 } };
