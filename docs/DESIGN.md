# DESIGN.md — Sistema de juego de Mike's Life

Documento de referencia para toda la lógica de juego (XP, categorías, Focos, actividades).
Diseño v1 cerrado. Cualquier cambio aquí debe discutirse explícitamente, no improvisarse durante la implementación.

## Filosofía core

- **Presencia sobre productividad**: ver una película con atención plena cuenta; hacerlo en "modo zombie" no. El objetivo es el enganche intencional, no maximizar horas productivas.
- **Consumo pasivo / scroll** es la "Sombra" implícita del sistema — se combate con refuerzo positivo, nunca con castigo.
- **Refuerzo positivo únicamente**: un sistema punitivo (pérdida de XP, bajada de nivel) genera evitación y ansiedad en vez de motivación. Rechazado explícitamente.
- **Los niveles NUNCA bajan como castigo.** Ni por inactividad ni por "recaídas". Esta es una decisión de diseño explícita y central.
- **Excepción: deshacer un registro de hoy.** La regla anterior protege contra el castigo — algo que el usuario hizo (o dejó de hacer) y que el sistema le reprocha. Corregir un registro equivocado del mismo día (foco o intensidad mal elegidos) es distinto: esa XP nunca se ganó de verdad, así que restarla no es un castigo, es arreglar un dato mal introducido. **Implementado**: `DELETE /activities/:id`, acotado a actividades de hoy — la ventana existe para que sea corrección de un despiste reciente y no un mecanismo para "arrepentirse" de un día entero con perspectiva. Revierte la XP en cascada (foco si lo tenía, y categoría) y recalcula el nivel de verdad, sin el tope de "nunca baja" que sí aplica a `applyXp`. Si el foco estaba congelado y cae por debajo de nivel 20, se descongela.
- En vez de castigo: indicador visual de "X días desde la última XP en esta categoría/Foco" — señal honesta, no punitiva. Se deriva de la fecha de la última actividad (no necesita campo nuevo en el modelo de datos). **Implementado** para categorías en la home: `lastActivityAt` en `GET /categories` y `client/src/lib/fecha.ts` lo traduce a HOY / AYER / HACE N DÍAS, en rojo a partir de una semana. Falta llevarlo a los Focos.

## Las 5 categorías (fijas, nombres y orden finales)

1. **Cuerpo** — actividad física, ejercicio, salud, evitar el alcohol
2. **Mente** — ocio consciente; presencia genuina vs. evasión/modo vacío
3. **Corazón** — relaciones: pareja, hijos, amigos. Pareja/familia viven como Focos destacados dentro de esta categoría, no como categorías aparte
4. **Disciplina** — constancia y compromiso
5. **Ingenio** — aprendizaje de nuevas skills (Arduino, idiomas, arte, código). Se distingue de Mente por la adquisición activa de competencia, no solo el disfrute consciente

## Focos (dentro de cada categoría)

- Tags creados por el usuario (ej: Arduino, Inglés, Pareja) — sin fecha de fin
- Nivel máximo: **20**, planteado como arcos estilo Confidant de Persona 5
- Curva de XP: coste de **alcanzar** el nivel n = `floor(base * n^exponente)`, acumulando desde n=2 (el nivel 1 es el punto de partida y no cuesta nada). Implementada en `server/src/lib/xpCurve.ts`
  - Focos: `base = 8`, `exponente = 1.35` → nivel 2 a 20 XP, nivel 20 a 4.099 XP acumulada
  - `currentXp` se guarda siempre como XP acumulada total histórica; el nivel se deriva de ella, nunca se resetea
  - Valores sujetos a revisión en la sesión de balanceo pendiente
- 3 hitos narrativos en el camino a nivel 20
- Al llegar a nivel 20: el Foco se congela como trofeo de maestría permanente; opción manual (no automática) de generar un Foco hijo más especializado empezando en nivel 1
- **Cerrar un Foco a mano** (`PATCH /focuses/:id` con `{ frozen: true }`, en la interfaz el botón «cerrar» de la ficha): no todo lo que se sigue termina en el nivel 20. Acabaste el libro, perdiste los cuatro kilos, el objetivo dejó de tener sentido. Cerrarlo lo deja igual que un Foco congelado: deja de aceptar actividad y pasa a poder engendrar un hijo especializado. **Su XP no se toca** — sigue contada en la categoría, coherente con la regla central
  - No se guarda una segunda bandera para distinguir los dos casos: `frozen` con el nivel al máximo es maestría, `frozen` por debajo solo puede venir de un cierre a mano. Todo lo que hay que saber ya está en los datos
  - Un cierre se puede reabrir (`{ frozen: false }`); la maestría **no**, y el servidor la rechaza: lo primero es una decisión y las decisiones cambian, lo segundo se ganó
- **Borrado de Focos** (`DELETE /focuses/:id`, en la interfaz con pulsación mantenida sobre la ficha):
  - Las actividades **no se borran**: ocurrieron y su XP ya está sumada en la categoría. Se desvinculan (`focusId = null`) y siguen en el historial. Borrarlas equivaldría a restar XP, que contradice la regla central
  - Un Foco con hijos se rechaza con 400: el hijo es una especialización del padre y quedaría colgando de nada
  - Un Foco congelado sí se puede borrar: "permanente" describe que no se descongela, no que sea indestructible

## Categorías

- Nivel máximo: **99** (arco largo, multi-año, sin techo de contenido)
- Misma familia de curva de XP que los Focos pero con base/exponente distintos — más lenta, sostenible para 99 niveles sin tiempo desproporcionado en niveles altos (60+)
  - Categorías: `base = 35`, `exponente = 0.7` → nivel 2 a 56 XP, nivel 99 a 51.185 XP acumulada
- También tienen hitos narrativos cada N niveles — intervalo TBD

## Registro de actividades

- **Siempre retroactivo** (después del hecho, nunca timer/sesión en vivo)
- Sin catálogo predefinido de actividades
- Botón único "Registrar actividad" → formulario mínimo:
  - Categoría (obligatorio)
  - Foco (opcional, debe pertenecer a la categoría seleccionada)
  - Descripción libre (**opcional**: lo que cuenta es que ocurrió y con qué intensidad; se guarda como cadena vacía y la interfaz la muestra como "Sin descripción")
  - Intensidad

### Intensidad (tiers fijos, sin escalado por categoría)

| Tier | XP |
|------|-----|
| Chispa | 10 |
| Impulso | 20 |
| All-Out | 35 |

### Cascada de XP (1:1)

- Si hay Foco seleccionado → la misma XP va al Foco **y** a la categoría padre simultáneamente
- Si no hay Foco → la XP va solo a la categoría

## Misiones (lista de pendientes)

Llamadas, gestiones, recados: cosas que hay que hacer, no actividades que ya pasaron. Viven aparte del registro, pero conectadas a él. Es el To-Do que estaba diferido a la 1.1, en versión sencilla.

- **Apuntar cuesta dos segundos**: solo el título es obligatorio. Cuándo (HOY / MAÑANA / una fecha) y categoría son opcionales y solo aparecen cuando ya has escrito algo
- **XP opcional**: sin categoría, una misión no da nada, es solo una lista. Con categoría, cumplirla registra una **Chispa** (10 XP) en esa categoría, en la misma transacción que la marca. Es la intensidad más baja a propósito: presencia sobre productividad, un recado no vale lo que un entrenamiento. Sin foco: se valoró y se dejó fuera por sencillez
- **Desmarcar**: una misión sin XP se desmarca siempre. Una que dio XP solo el mismo día, y al desmarcarla se deshace su actividad: es la misma excepción de "deshacer un registro de hoy", no otra
- **Borrar** una misión cumplida no toca su XP: la actividad ocurrió y se queda, como al borrar un foco
- La fecha límite se guarda como **día local** (`AAAA-MM-DD`), no como instante: "vence hoy" tiene que significar el hoy del usuario, y solo el navegador conoce su zona horaria
- `activityId` no es clave foránea a propósito: Turso las aplica, y la actividad se puede seguir deshaciendo desde el historial de su categoría. Si ya no existe, desmarcar simplemente reabre
- Las cumplidas se ven una semana (plegadas al fondo); después dejan de listarse
- **Interfaz** (`MissionsPage`, `/missions`): se entra desde la barra inferior, con un número terracota que cuenta lo que vence hoy o ya ha vencido. Arriba, el **pulso del día** (`DayPulse`): un anillo terracota que se cierra con lo que cumples hoy, la cuenta («1/4») y una frase según cómo vayas («Te quedan 3.», «Día despejado.»); dejar limpio el día suelta un confeti suave, una vez. Debajo, una sola línea para apuntar. Debajo, grupos por urgencia con títulos en serif y un dibujo propio cada uno: Vencidas (reloj de arena, en terracota), Hoy (sol), Próximas (calendario), Algún día (nube) y Hechas (plegadas). Cada misión es una **línea**, no una tarjeta: el aro de la izquierda cumple (y lleva el color de su categoría desde antes de marcarlo), el texto abre la hoja de edición, y a la derecha una **ficha de fecha** (el día en serif y el mes debajo; «Hoy» en tinta; en terracota si ya venció), para que la lista se lea como un pequeño calendario. Al cumplir, el aro se rellena del color de la categoría mientras el tic se dibuja, una línea tacha el título de izquierda a derecha y la fila viaja a «Hechas». Se probó un cuaderno (hoja con margen rojo, agujeros de anilla, tic a lápiz): descartado, nada de skeuomorfismo. Si el título empieza por «Llamar…», «Pagar…», «Comprar…», lleva un icono de teléfono, papeleo o bolsa: se lee del texto, no hay que clasificar nada

## Refugio (ocio en curso)

Los videojuegos, libros, series, películas, anime y manga/cómic que tienes entre manos. Se llamó «Guarida» en la etapa Persona; con el rediseño pasó a **Refugio** (en el código sigue siendo `Lair` / `works`, y las rutas `/lair` y `/lair/:id`). El tipo `comic` se muestra como «Manga».

**Cada obra es un sitio distinto** (7 dic 2026). La versión anterior eran pósters del color de su tipo con el icono de fondo: seis tarjetas iguales, «planas y aburridas», y Miguel no usaba la app. Ahora cada obra lleva lo suyo, escrito a mano para ella:

- **Su póster** (`theme`, `lib/workArt.ts`, `WorkArt.tsx`): un paisaje pequeño dibujado en código —un cielo, algo en él (sol, luna, eclipse, planeta) y un terreno debajo (montañas, bosque, ciudad, mar, dunas, colinas, rejilla, mar de nubes o vacío)— en seis colores. The Witcher 3 es un bosque frío con luna; Berserk, un eclipse rojo sobre picos; Vagabond, un sol rojo y un árbol solo. La semilla es el título, así que dos obras nunca comparten dibujo, y una obra sin `theme` recibe uno derivado de su título hasta que alguien se lo elige (hoja «Editar»: 13 paletas, terreno, cielo y estrellas, con vista previa). Sin carátulas ni peticiones a terceros: nada que se rompa, y nada de imágenes que compitan por la atención
- **Su motivo** (`theme.motif`, opcional): una silueta propia plantada en el paisaje, contra el cielo y el halo del astro, que es lo que hace el póster *de esa obra* y no de cualquiera: el espadón clavado bajo el eclipse (Berserk), dos katanas cruzadas (Vagabond), un castillo entre los pinos (The Witcher 3), una torre sobre los tejados (Persona 5), una manzana en la noche (Death Note), un ovni con su haz (X-COM), una nave (Hail Mary), una fábrica humeando (Factorio), un saguaro (Red Dead Redemption 2), cúpula y minaretes (El médico), un racimo de gemas con una encendida por dentro (Path of Exile 2), un drakkar a vela en el camino de luz del sol (Vinland Saga), un cometa sobre un mar de nubes (El atlas de las nubes). Se pidieron «imágenes más personalizadas de la obra»; siguen siendo dibujos propios y sencillos, no carátulas ni personajes. Hay catorce motivos dibujados (`MOTIFS`, además de «Nada»; el último, una cabaña, es el del propio Refugio), y añadir uno es añadir un `case` en `motif()` de `WorkArt.tsx`
- **Su frase** (`tagline`): cómo quieres vivirla («Por las historias, no por los interrogantes del mapa»)
- **Su camino** (`milestones`): los **hitos**, en orden. Son los momentos que merece la pena vivir en esa obra, pensados para quien la vive, **no una lista para completarla al 100 %** («Navega a Skellige: sube a una cima y mira un minuto»). Cada uno lleva título y, si quiere, una nota de por qué o cómo. **Los que pida la obra**: un libro corto puede tener seis y un juego de cien horas, veinte (The Witcher 3 lleva 19); el límite del servidor es 60.
  - **Sin destripes, nunca** (pedido el 7 dic 2026: «no destripes siguientes cosas, rollo de qué va un Palacio en Persona»). El título y la nota de un hito que aún está por delante no nombran personajes, lugares, jefes ni giros, ni cuentan de qué va lo que viene: se parte por tramos neutros («Segundo Palacio», «Tomos 9–11», «Episodios 18–25», «Tercera parte») o se da una pista que solo se reconoce al llegar («Cuando te sienten a una mesa, quédate»), y se cuenta **cómo** disfrutarlo, no qué pasa
  - **Su nombre de verdad** (`reveal`, opcional): lo que el hito era, guardado hasta que se marca. Marcado «Segundo Palacio» pasa a llamarse «El museo»; «Maximum 6–7», «El Eclipse». Aparece desenfocado en el color de la obra y se asienta. Por delante solo lo delata una estrella (✦), y la hoja de editar lo mantiene cerrado hasta que se pide verlo. Desmarcar lo vuelve a guardar
  - **El camino por delante se pliega**: a la vista quedan lo hecho, el siguiente y dos más; el resto espera tras «Y N más por delante. Ver todo el camino». Al marcar uno, el siguiente oculto llega a su sitio
  - Al pegar un camino entero, cada línea es `Título — nota >> nombre de verdad`; la petición para un asistente pide ya ese formato y repite la regla de los destripes. El primero sin marcar es el «Siguiente» y sale en el póster
  - **Segunda pensada (8 dic 2026).** Miguel pidió repasar todos los caminos, «tanto en fondo como en forma». Lo que salió de ahí vale para los que se escriban después (la petición para un asistente lo pide también):
    - **Todo hito se puede marcar.** Nada condicional («si te pica», «si surge», «si te has quedado»): un hito que quizá nunca toque deja clavado el «Siguiente» del póster y, desde que el porcentaje sale de los hitos, impide llegar al cien por algo que era opcional. Lo opcional va en la nota del hito donde surge («Si te engancha, en Novigrado hay un torneo») o en el «Sin culpa»
    - **El último es un cierre, no un extra.** Despedirse del paisaje, releer la primera página, pensarlo un minuto antes de mirar internet, decidir si se sigue. La película o el anime de después no son un hito: van al «Sin culpa»
    - **Lo que tiene fecha va delante.** El único aviso práctico de Persona 5 Royal (el arcano Consejero) estaba en el puesto 13, plegado: ahora tiene un primer paso que se ve desde ya y el plazo, justo antes de cuando aprieta
    - **Los tramos siguen la edición que lee** (Berserk va en libros Maximum, de dos tomos cada uno) **y son cortos**: en un manga largo, de dos a cuatro tomos por parada, cada una con su nombre de verdad. Los de seis o siete tomos eran mes y medio sin marcar nada
    - **Los momentos son de esa obra.** «Una doble página que te pare» estaba en tres mangas: se queda en Berserk, que va de eso, y los otros tienen el suyo (en Vagabond, un capítulo casi sin palabras y el paso de la plumilla al pincel; en Vinland Saga, una frase que vuelve)
    - **Títulos cortos**, de menos de unos 45 caracteres: el del siguiente sale en el póster en dos líneas. El detalle va en la nota
    - **Lo ya marcado toma la misma forma** que lo que viene (tramo neutro y nombre de verdad), sin tocar su fecha
    - El porcentaje de dos obras empezadas bajó al cambiar el número de paradas (Berserk, de 20 a 11 %; Vagabond, de 12 a 7 %). No es XP ni castiga nada: mide el camino, y ahora se parece más a por dónde va de verdad
- **Sin culpa** (`skipNote`): lo que puedes saltarte. Es la otra mitad de la misma idea: disfrutar, no completar
- **Los hitos no dan XP.** Sigue valiendo la regla de abajo: la XP sale solo del rato vivido. Marcar un hito es un apunte tuyo, se desmarca cuando quieras y no toca ningún nivel
- **Hay que escribirlos cada vez que entra una obra**, y es a propósito: unos hitos genéricos no servirían. Tres caminos: uno a uno («Añadir hito»), varios de golpe («Escribir varios»: un hito por línea, «Título — nota», más las líneas opcionales `Frase:` y `Saltar:`), o **copiar la petición** que genera la propia hoja, pasársela a un asistente y pegar su respuesta, que ya viene en ese formato. Pegar nunca pisa una frase o un «sin culpa» que ya hubieras escrito. No se llama a ninguna IA desde la app: costaría dinero y rompería el requisito de tier gratuito
- `theme` y `milestones` son JSON en una columna de texto (migración 0004): la estantería es pequeña y siempre se lee y se escribe entera. El servidor solo valida su forma

**Pantallas:**

- **Refugio** (`LairPage`): arriba, su propio lugar (una cabaña en el bosque de noche, con luna y la ventana encendida) con el botón de añadir; debajo, lo último que tocaste, en un póster ancho con su frase, su «Siguiente» y el botón de sesión; el resto de lo que está en curso, en pósters altos de dos en dos (si queda uno suelto, ocupa la fila entera); **Para después**, en líneas con una ventanita a su paisaje; **Terminados**, una pared de cuadraditos de tres en fila. Todo se ve bajando, sin desplazamiento lateral. Los filtros por tipo solo aparecen cuando hay más de un tipo
- **La obra** (`WorkPage`): su paisaje de lado a lado arriba, con el título grande y la frase; debajo, «Jugué/Leí/Vi hoy» y «Terminado»; su camino como una línea con estaciones (el aro marca, el texto abre la edición, donde también se sube, baja o quita); y el «Sin culpa» como una cita. Al tocar un póster, su dibujo viaja hasta la cabecera
- **En Inicio**: «Entre manos», el póster de lo último que tocaste, para registrar la sesión sin entrar al Refugio; y «Para hoy», las misiones vencidas o de hoy
- En cada póster, el avance es una línea de segmentos, uno por hito; sin hitos, una barra con el **porcentaje** (`percent`, 0 a 100, que se pone en «Editar»). Desde el 8 dic, con hitos también sale el porcentaje (hitos cumplidos sobre el total, `journey().percent`): Miguel pidió ver «el porcentaje que llevo completado». En la esquina de cada póster como una cifra en serif, y en la pantalla de la obra como la cifra grande junto al «5 de 19 hitos», contando hasta su valor. Los diez circulitos que se tocaban en la tarjeta se retiraron: con hitos, el porcentaje dejó de ser la medida

**Reglas que no cambian:**

- **XP: solo por sesiones.** «Jugué / Leí / Vi hoy» abre una hoja con las tres intensidades (`useWorkSession`, la misma desde el Refugio, la obra o Inicio) y registra una actividad en **Mente** (ocio consciente), con el título como descripción y en la misma transacción que apunta `lastSessionAt`. Tener cosas en la lista, marcar hitos o terminarlas no da XP: cuenta el rato vivido con presencia, no el consumo. Deshacer la sesión es deshacer esa actividad, con la misma excepción de siempre
- Cada obra tiene **tipo**, **título**, **estado** (en curso / para después / terminado) y una línea opcional de **progreso en texto libre** («T2 · E5», «pág. 140»)
- Las fechas siguen al estado en el servidor: empezar pone `startedAt` (la primera vez), terminar pone `finishedAt`, y sacar algo de terminados lo borra
- Terminar pide una nota opcional de 1 a 5 puntos y la obra pasa a **Terminados**; desde su pantalla se puede retomar
- Borrar una obra no toca las sesiones registradas: ocurrieron y su XP se queda en Mente
- Se probaron carruseles laterales, una balda de lomos de libro y los pósters de un solo color: descartados, lo primero porque esconde cosas, lo segundo por skeuomorfismo y lo tercero por plano

## Dirección visual: viva (7 dic 2026)

La calma funcionó un tiempo y luego dejó de bastar: Miguel pasó casi un mes sin abrir la app y pidió «toda la caña del mundo»: diseño guay, animaciones, color, que dé ganas de verla. Esta sección **manda sobre la de «calma»** de abajo allí donde se contradigan; lo que no se menciona aquí sigue como estaba (tipografías, hojas, deshacer, hápticos, sonido apagado por defecto, nada de skeuomorfismo, nada de desplazamiento lateral, todo se apaga con `prefers-reduced-motion`).

- **Un solo idioma: lugares.** Cada cosa importante es un sitio con su color y su luz. Las obras tienen su paisaje (ver «Refugio»); **Inicio también**: su cabecera (`home-hero`) es el mismo par de colinas con un árbol bajo el cielo de la hora (`SKY_BY_DAYPART` en `lib/workArt.ts`: amanecer azul y melocotón, tarde clara, atardecer encendido, noche de estrellas con luna), con la fecha y el saludo encima. La tarjeta «Hoy» monta sobre su borde. Sustituye a la cabecera de revista y al sol junto al saludo: el sol ya está en el cielo
- **Paisajes vivos** (`WorkArt`, `alive`): al llegar, el terreno sube a su sitio y el astro sale por detrás; después su halo respira (9 s), una de cada tres estrellas titila y, de tarde en tarde, cae una fugaz. Las miniaturas de «Para después» van quietas. Deja de valer «un solo ser vivo»: ahora cada póster lo es, despacio y en pequeño
- **Paleta a plena voz:** Cuerpo bermellón `#C8553A`, Mente violeta `#7A4FA3`, Corazón frambuesa `#C2476B`, Disciplina azafrán `#CF8A1F`, Ingenio esmeralda `#2F8F6F`; tinta `#241E1B`. Ya no son acentos finos: **el color llena superficies** con texto en papel encima
- **Categorías a todo color:** primero fueron bandas (`cat-band`, 7 dic) con el anillo de progreso a un lado y el nivel grande al otro; desde el 8 dic son **pósters** de su propio lugar (ver «Renovación», abajo). Lo que se mantiene: el color llena la superficie y el texto va en papel encima
- **Barra inferior:** una píldora de tinta se desliza de un sitio a otro con un pequeño rebote (`nav-glider`) y el icono del sitio al que llegas hace «pop»; el **+** es bermellón, con luz, y gira al pulsarlo
- **Registrar** toma el color de lo que registras: desde el 8 dic, también su paisaje (ver «Renovación», abajo). Las intensidades llevan una, dos o tres chispas y el botón final va en ese color (`pick`, `sparks`, `btn-accent`)
- **Marcar** (una misión, un hito): el aro hace «pop» y suelta una onda de su color (`ring-burst`)
- Los títulos de sección van en la serif (`SectionTitle`)
- **Dos temas, día por defecto** (`lib/theme.ts`, `html[data-theme]`): el tema noche se hizo predeterminado el 7 dic y el mismo día se pidió lo contrario: «el default tiene que ser el modo claro y se tiene que poder cambiar súper fácil». El interruptor (luna de día, sol de noche) vive **arriba en Inicio, junto al del sonido**: el 7 dic se llevó a la barra inferior para tenerlo a un toque desde cualquier pantalla y al día siguiente Miguel lo devolvió a su sitio («estaba bien donde estaba, arriba al lado del del sonido»). El tema nuevo se abre en círculo desde el propio botón. La elección se recuerda en el dispositivo. Cambiar de tema es solo cambiar tokens (`--color-sand`, `paper`, `line`, `mist`, `ink`…): por eso filetes y cristales se escriben como mezclas de `--color-ink` / `--color-paper` y no como `rgb()` fijos, y lo que vive sobre un color propio (póster, banda, botón encendido, aro marcado) fija localmente papel crema y tinta
- **La noche es un cielo, no un panel oscuro**: índigo (`#11142e`), no casi negro, con sus estrellas impresas en el fondo, una docena que respiran, una fugaz dos veces por minuto (`NightSky.tsx`) y la luz de la hora en el horizonte, detrás de la barra. Se pidió que no pareciera «la típica de Vercel»: fondo negro, mancha de luz difusa y tarjetas de cristal es justo eso
- **Las categorías son lugares** (`PlaceArt.tsx`, `PLACES` en `lib/workArt.ts`): cada una tiene su paisaje en su color (montañas para Cuerpo, bosque de noche para Mente, mar para Corazón, dunas para Disciplina, ciudad encendida para Ingenio) y el **nivel va escrito dentro de su sol** (`LevelSun.tsx`), con el anillo de progreso del nivel alrededor. Sustituye al degradado con anillos concéntricos. Misiones tiene el suyo (dunas cálidas) y el Refugio también (una cabaña en el bosque, de noche, con la ventana encendida)
- **Sin rótulos en mayúsculas espaciadas**: «Siguiente», «Hoy» o el día de la semana van en serif cursiva o en caja baja. El mes abreviado de una fecha («24 NOV») es la única excepción, porque es un sello de calendario
- **El sol de Inicio está donde toca**: sale por la izquierda, está en lo más alto a media jornada y baja por la derecha (`orbAtHour`), de modo que la cabecera no es igual dos veces en el mismo día
- Lo que **sigue prohibido**: sacudidas, destellos a pantalla completa, sonido sin pedir, movimiento atado al scroll y texto que se mueve dos veces al cambiar de pantalla

### Comodidades (7 dic 2026)

- Un póster se abre tocando **cualquier parte**, texto incluido; solo su botón de sesión atrapa el toque.
- Volver de una obra al Refugio, o de una categoría a Inicio, devuelve al punto de la lista donde se estaba; cambiar de pestaña empieza arriba.
- El Refugio recuerda la estantería elegida (Juegos, Libros…) mientras dure la visita.
- El trazo de hitos de un póster se entinta tramo a tramo al llegar; en el camino, la línea baja hasta la parada siguiente y su aro se abre al pasar a ser «la siguiente».

### Renovación (8 dic 2026): cada pantalla abre con su lugar

Miguel pidió «renueva la UI para que sea increíble». Lo que ya le gustaba eran los paisajes (los pósters del Refugio, la cabecera de Inicio); lo que quedaba de plantilla eran las cajas: bandas iguales, tarjetas pastel para los focos, un formulario para registrar. La renovación lleva los paisajes a todas partes y quita cajas. Tres reglas:

- **Primero el dibujo.** Toda pantalla abre con su lugar de lado a lado, redondeado solo por abajo (`place-hero`; `place-hero-short` en las que son ante todo una lista): Inicio el cielo de la hora, cada categoría su paisaje, Misiones sus dunas, el Refugio su cabaña, el Historial el paisaje de su categoría, y Registrar el del lugar que eliges
- **El sol lleva la cifra.** El nivel de una categoría va escrito en su sol y el anillo que lo rodea se cierra con el progreso del nivel (`LevelSun`). En Registrar el sol lleva la XP que vas a ganar; en la hoja de resultado, la que has ganado
- **Líneas, no cajas.** Lo que es una lista (focos, historial) va en líneas sobre la página, con filetes, sin tarjeta alrededor

Pantalla a pantalla:

- **Inicio, las cinco categorías** (`PlacePoster`, `place-grid`): un mosaico de pósters de dos en dos con **Corazón en el centro a todo lo ancho** (el mar es el paisaje que mejor aguanta el formato apaisado; montañas y bosque encima, dunas y ciudad debajo). El orden sigue siendo el fijo. Cada póster: su icono sobre cristal, el nivel en su sol, el nombre, cuándo fue la última vez, lo que falta y un **«+»** que abre la hoja de registro rápido de ese lugar (`QuickLogSheet`): cabecera con su paisaje, una fila por foco activo y otra «Sin foco», cada una con las tres intensidades. Un toque registra, cierra la hoja y deja el aviso con «Deshacer». Sustituye a las bandas y al desplegable de focos bajo cada una: cinco tiras iguales se leían como una lista y el paisaje era una rendija
- **«Hoy»** (`RhythmStrip`): la cifra del día y la racha más grandes, con la llama que tiembla, y los treinta días como **barras** en vez de puntos: el ritmo del mes se ve de un vistazo
- **Nubes** en el cielo de Inicio (`WorkArt`, `clouds`): tres, planas, que cruzan un poco y vuelven, cada una a su paso (más de un minuto por trayecto). De noche apenas se ven
- **La pantalla de una categoría** (`CategoryDetailPage`): su paisaje vivo arriba con el sol grande, «Faltan N XP para el nivel M» y la XP total; un botón de cristal lleva a Registrar con la categoría puesta. Los **focos** son un carril (`focus-list`): cada uno una línea con su anillo pequeño y el nivel dentro (un tic relleno si está terminado), y un hijo cuelga de su padre con una rama. «Nuevo foco» es la última línea, en trazo discontinuo. El **historial** son líneas con las chispas de la intensidad a la izquierda y la XP en serif a la derecha (`log-lines`, también en el Historial completo)
- **Registrar** (`LogActivityPage`): la cabecera es el cielo de la hora hasta que eliges categoría; entonces sube su paisaje y aparece su sol con la XP dentro, que **crece con la intensidad**, mientras el anillo enseña hasta dónde llegaría el nivel y una línea lo dice («Con esto subes al nivel 3»). Las categorías son **cinco ventanas redondas** a su paisaje: la elegida da un paso adelante y las demás uno atrás. La nota y la fecha, que casi nunca hacen falta, esperan plegadas en dos fichas («Añadir nota», «Ahora»). En un móvil normal cabe sin desplazarse, y el botón de registrar ocupa **el sitio de la barra inferior** (`log-dock`), que en esta pantalla se aparta: antes quedaba debajo de ella. A diferencia de la barra, **no se esconde al escribir**: es la única forma de enviar, y en Android un campo conserva el foco aunque cierres el teclado. Sube con el teclado y la nota se recoloca en el centro de lo que queda de pantalla
- **Hoja de resultado** (`ResultModal`): abre con el lugar donde ha sido (`PlaceHead`) y la XP ganada en su sol, cuyo anillo va de donde estaba el nivel a donde queda
- Retirados: `CategoryCard`, `ProgressRing`, `BackLink` y las clases `cat-band`, `band-orb`, `page-band`, `card-tinted`, `level-big`, `icon-solid`, `day-dot`

## Dirección visual: calma

Desde el 7 de noviembre de 2026 (matizada el 7 de diciembre: ver «viva», arriba). La estética anterior, el lenguaje gráfico de Persona (negro puro, sombras duras, paneles inclinados, rayos, golpes y sacudidas), queda archivada intacta en la etiqueta `v1.1-persona` y la rama `persona`. Era divertida de construir y demasiado agresiva para vivir con ella: Miguel no la usaba. Esta app es un rincón tranquilo de unos segundos al día, en un día ya lleno de estímulos y redes, y tiene que dar calma, no competir por la atención.

- **Superficies:** fondo arena plano y muy claro (`--color-sand` `#F3EEE5`); tarjetas de papel crema (`--color-paper` `#FBF8F2`) con un filete de 1px (`--color-line`) y una sombra apenas perceptible. Esquinas redondeadas (20px en tarjetas, píldora en botones y fichas). Nada inclinado ni recortado
- **Tinta:** carbón cálido (`--color-ink` `#2E2A25`), nunca negro puro; `--color-ink-soft` para lo secundario y `--color-ink-faint` solo para lo terciario. Todo el texto va en tinta, nunca en color de categoría
- **Paleta cálida y elegante** (8 nov 2026: los tonos anteriores le parecían de caramelo): tonos profundos y apagados, como joyas viejas, solo como acento. Cuerpo terracota tostada `#B0573C`, Mente ciruela `#7D5A85`, Corazón palo de rosa `#A8596A`, Disciplina ámbar ocre `#B07C2C`, Ingenio salvia oscura `#567A5C`. Fondo arena `#F2EBE0`, papel `#FAF6EE`, tinta `#2B2521`. En el Refugio, juegos en burdeos `#8C3A44` y pelis en azul petróleo `#3F6A72`. Cada pantalla pasa su color por `--accent`
- **Avisos sin alarma:** lo vencido, lo frío (más de una semana sin actividad) y los errores van en `--color-warn`, la terracota, en texto; nunca en bloques rojos
- **Tipografía:** **Figtree** para todo el texto, en mayúsculas y minúsculas normales y con cifras tabulares, y **Fraunces** (serif con el eje de suavidad al máximo, clase `display`) solo para lo que pone el tono: el saludo, los títulos de pantalla, la cifra del día y el nivel grande. La primera versión, solo sans y plana, se leía como un formulario; la serif le da voz. Nada en mayúsculas sostenidas
- **Saludo** (`lib/daypart.ts`): una frase dicha a Miguel por su nombre, al estilo de la home de Claude («¿Cómo va la tarde, Miguel?»). Hay varias por franja del día y se elige por fecha, no al azar: se mantiene toda la tarde y cambia al día siguiente. Ninguna pide nada. A su lado, un sol (o una luna de noche) en terracota que gira una sola vez al llegar
- **La luz de la hora:** dos manchas de luz muy suaves y fijas detrás de todo (`body::before`), con el tono según la franja (`data-daypart` en `<html>`, que pone `App.tsx` y se actualiza al volver a la app): melocotón por la mañana, miel por la tarde, lavanda al anochecer y gris frío de madrugada.
- **Piezas** (`client/src/index.css`, en `@layer components` para que las utilidades de Tailwind puedan ajustarlas): `card`, `btn` (tinta), `btn-soft` (papel), `btn-danger` (texto terracota), `link-quiet`, `chip` (se rellena de tinta al pulsarla), `icon-pick` y `icon-disc` (icono en círculo teñido), `field`, `field-label`, `progress` (pista fina con relleno de acento), `skeleton`. Componentes de maquetación compartidos en `components/Layout.tsx` (`BackLink`, `SectionTitle`)
- **Diálogos:** hojas que suben desde abajo sobre un velo suave (`DialogFrame`); en pantalla ancha, centradas
- **Personalidad, sin ruido** (segunda vuelta, 7 nov 2026: la primera versión calmada le resultó «muy aburrida de ver» y echaba de menos la personalidad de Persona). Se recuperó el ADN de Persona en voz baja:
  - **Categorías en la home, como el sumario de una revista** (`cat-entry`): cada una es una entrada entre filetes finos, sin panel ni tarjeta: su número en cursiva y en su color («01»…«05»), el icono dentro de un **anillo de progreso** (`ProgressRing`), el nombre grande en serif, cuándo fue la última vez y el nivel como cifra. Antes fueron tarjetas de color con sombra (demasiado «tarjeta típica») y paneles pastel (lo más genérico que quedaba)
  - **Nivel protagonista** (`level-big`): la cifra en serif, en el color de la categoría oscurecido hacia la tinta
  - **Contraste:** la tarjeta «Hoy» es la única superficie oscura (`card-ink`), compacta: una línea con la XP del día y la racha (con una llamita) y debajo los 30 días en color miel (puntos hasta el 8 dic; desde entonces **barras**, más altas cuanto más tuvo el día, que suben una tras otra al llegar). Lo que contiene un día se muestra solo al tocarlo
  - **Textura de papel:** grano fijo y muy leve sobre todo (`body::after`), para que los colores planos se lean como tinta impresa
  - **Movimiento con muelle:** las cosas aterrizan con un pequeño rebote, las barras se llenan desde cero al llegar, la XP ganada sube y se desvanece, el círculo de una misión hace «pop» al marcarse
  - **Subir de nivel suelta un confeti suave**: un anillo de puntos en los cinco colores, compuesto y no aleatorio, justo cuando la barra se llena
  - Los acentos de categoría subieron un punto de saturación para que el pastel no se apagara
- **El juego, presente pero callado:** nivel como «Nivel 3» en texto, barras finas, la racha y el «+XP de hoy» en una tarjeta discreta de la home. La XP ganada aparece unos segundos junto al foco y se va. Subir de nivel lo dice la hoja de resultado con palabras («Cuerpo sube a nivel 4») y la barra se llena y vuelve a empezar: sin banda, sin destello, sin sacudida
- **Cabecera de la home, de revista:** «Mike's Life» pequeño en serif cursiva, sobre un filete fino que se desvanece por los extremos y se interrumpe en el centro con un punto terracota; debajo, la fecha como una línea de portada —el día en cifra serif grande, y a su lado el día de la semana en versalitas espaciadas y el mes en cursiva—; y debajo, el saludo
- **Flujo entre pantallas** (View Transitions, `lib/viewTransition.ts` y `ScreenTransition.tsx`): la página se funde, corto (0,22 s) y sin desplazamiento, y lo que existe en las dos pantallas con el mismo `view-transition-name` viaja de una a otra: **el paisaje y el sol de una categoría viajan de su póster de Inicio a la cabecera de su pantalla** (`place-art-N`, `cat-sun-N`), y al volver hacen el camino inverso. Se probó antes un deslizamiento lateral con la tarjeta entera transformándose: en el móvil todo el texto se movía en cada cambio y se leía como parpadeo, no como calma. Las filas que viajan dentro de una lista llevan `view-transition-class: row` y se recortan en vez de estirarse, para que el texto no se deforme por el camino. Las entradas escalonadas (`settle`) solo se reproducen al abrir la app (`data-booted`): repetirlas en cada pantalla movía las letras dos veces La barra inferior no se mueve. Dentro de una pantalla, las listas se reordenan solas: una misión cumplida viaja a «Hechas» y el resto cierra el hueco; una obra terminada vuela de su tarjeta a su hueco en Terminados
- **Pantallas al instante:** el cliente guarda en memoria la última respuesta de cada GET (`peek` en `api/client.ts`) y cada pantalla se pinta con ella mientras se refresca por detrás. Además de quitar esqueletos al volver, es lo que permite la transición de la tarjeta: la cabecera del detalle tiene que existir en el primer fotograma para que la tarjeta tenga adónde ir
- **Al volver a la app** (`useOnReturn`): si llevaba más de 30 s en segundo plano, Inicio, Misiones, Refugio y el detalle se recargan solos. Una PWA se queda abierta días: sin esto, la home seguía con la fecha, el saludo y el «Hoy» de ayer
- **Sin conexión, lo que ya ves se queda:** si una recarga falla y la pantalla ya tiene datos, se mantienen y una línea discreta (`StaleNotice`) explica que pueden no estar al día, con «Reintentar». El panel de error a pantalla completa queda solo para cuando no hay nada que enseñar
- **El número de Misiones en la barra** se actualiza en cuanto cumples una (evento `missions-changed`), no al cambiar de pantalla
- **Vibración** (`lib/haptics.ts`): un toque mínimo al ganar XP, uno doble al cumplir o terminar algo, un pequeño adorno al subir de nivel y un roce al marcar el porcentaje. Va siempre, aunque el sonido esté apagado, porque no hace ruido; las dos cosas salen juntas de `cue()` en `lib/sound.ts`. Se apaga con la reducción de movimiento
- **Deshacer sin buscarlo** (`lib/toast.ts`, `Toaster.tsx`): registrar son dos toques, así que equivocarse también. Tras un registro rápido, una sesión, una misión cumplida o una obra terminada aparece 5 s una línea oscura sobre la barra con «Deshacer». Si hubo subida de nivel no sale: la hoja de resultado ya lo ofrece. Es la misma excepción de deshacer de siempre
- **El botón atrás cierra la hoja** (`lib/backToClose.ts`): con un diálogo abierto hay una entrada de más en el historial, y atrás cierra el de arriba en vez de salir de la pantalla. Las hojas también se cierran deslizando hacia abajo desde su asa, y lo de detrás no se mueve mientras están abiertas
- **Objetivos para el dedo:** los circulitos de progreso, los días de «Hoy», los aros de misión y los textos pequeños dibujan poco pero reciben el toque en una zona mucho mayor. La barra inferior se aparta mientras escribes, y el teclado empuja las hojas hacia arriba (`interactive-widget=resizes-content`)
- **Formularios que explican:** el botón de registrar dice qué falta o cuánto vale («Elige una categoría», «Registrar · +20 XP»), cada intensidad lleva lo que significa (un rato, en serio, a tope) y la descripción crece con lo que escribes
- **Sin teclado a destiempo:** editar una misión ya no abre el teclado solo (tapaba la hoja); añadir una obra nueva sí, porque es lo que vas a hacer
- **Desplegables que crecen** (`Collapse.tsx`): las intensidades bajo un foco y la nota de Registrar se abren creciendo hasta su altura y se pliegan, en vez de aparecer de golpe
- **Cifras que cuentan:** la XP de hoy y la racha cuentan hasta su valor al llegar (`useCountUp`)
- **Un solo ser vivo:** el sol del saludo respira muy despacio (7 s por ciclo). Es la única animación en bucle de la app, aparte del esqueleto de carga
- **Movimiento:** solo a la llegada, corto y suave. Las cosas aterrizan con un pequeño rebote (`settle`, escalonado con `--delay`), las hojas suben y lo que cambia de sitio viaja (ver «Flujo»). Nada en bucle salvo el esqueleto de carga. Todo se apaga con `prefers-reduced-motion`
- **Sonido** (`client/src/lib/sound.ts`, función `cue`, que también vibra): **apagado por defecto**, se activa con el altavoz de la home y se recuerda en el dispositivo. Solo tres, todo ondas senoidales suaves y sin golpes: `earn` al ganar XP (dos notas cercanas, como una campanilla), `done` al cumplir una misión o terminar una obra (una nota grave y redonda) y `levelUp` (un acorde que se construye nota a nota). Nada en toques normales ni al navegar
- **Iconos:** dibujados en código en rejilla de 24 (`CategoryIcon`, `MissionIcons`, `WorkIcons`), a dos tonos (trazo sobre relleno suave del mismo color y un acento sólido). **La regla: tienen que decir qué son a 20 px antes que ser ingeniosos**; se comprueban en una hoja a 16, 22 y 30 px antes de entrar. Categorías: Cuerpo un torso con tableta; Mente una cabeza con un brote dentro; Corazón dos personas con un mismo corazón por cuerpo; Disciplina el bucle que se cierra con un tic; Ingenio una bombilla con una chispa. Refugio: un mando, un libro abierto, una tele con «play», una claqueta, un niño chibi de ojos grandes con su mechón (anime) y una página de viñetas con bocadillo (manga). Descartados por no entenderse: cabeza con sol y agua (bombín y bigote), paraguas, constelación, mojón de piedras (en ocre y pequeño recordaba a otra cosa), ojo con estrella, explosión de viñeta y palomitas (un cubo de basura). Inicio es una casita con chimenea y el Refugio una taza humeante. Al elegir tipo de obra, el icono va siempre con su nombre
- **Estaciones** (`lib/season.ts`): un guiño discreto según la época. En otoño, unas pocas hojas caen despacio una sola vez al abrir la app (`AutumnLeaves`), el centro del filete de la cabecera es una hojita en vez del punto y el saludo suma alguna frase de otoño («Tarde de otoño, Miguel»)
- La barra de XP mide el progreso **dentro** del nivel, no la XP total. `GET /categories` lo devuelve ya calculado (`progress`, `xpToNextLevel`, `atMaxLevel`) vía `server/src/services/categoriesService.ts`, para que la curva siga teniendo una única fuente de verdad en `server/src/lib/xpCurve.ts` y el cliente no la duplique
- Layout:
  - Home: fecha y saludo sobre el cielo de la hora, la tarjeta «Hoy» (XP de hoy, racha y los últimos 30 días como barras que se tocan), «Entre manos» (el póster de la obra que tocaste por última vez), «Para hoy» (misiones vencidas o de hoy) y las 5 categorías como un mosaico de pósters (su paisaje, su icono, el nivel en su sol, cuándo fue la última vez, lo que falta y un «+» para registrar ahí mismo)
  - Tap en categoría → su paisaje de lado a lado con el nivel en su sol, sus focos como un carril y su historial en líneas
  - **Gesto de los Focos** (`useQuickLog` + `QuickIntensities`): en la pantalla de la categoría, tocar un foco activo despliega las tres intensidades y registra en el sitio; tocar uno congelado crea su hijo. En Inicio, el «+» de cada póster abre una hoja con todos los focos de ese lugar y sus intensidades ya a la vista (un toque registra): son los mismos dos toques de siempre, sin desplegable. Mantener pulsado un foco, o su botón «···», abre la hoja de gestión (`FocusMenu`: renombrar, cerrar/reabrir, borrar). El botón existe porque la pulsación larga no se descubre mirando ni se alcanza con teclado
  - **Barra flotante inferior** (`BottomNav`) en todas las pantallas: una píldora de cristal esmerilado (translúcida, con desenfoque) con los tres sitios —Misiones, **Inicio** en el centro y Refugio— y, aparte, el círculo de tinta **+** para registrar, la acción principal. Inicio faltaba en la barra: desde Misiones o el Refugio solo se volvía con el gesto atrás del móvil. La pantalla actual se marca con la tinta plena sobre una píldora suave. Mientras hay un diálogo abierto se aparta, y en Registrar también: allí su sitio lo ocupa el botón de registrar. `html` reserva el hueco de la barra de scroll (`scrollbar-gutter: stable`) para que nada centrado salte de lado entre pantallas
- **Icono de la app:** el sol terracota del saludo sobre arena, con un poco de la luz de la tarde en la esquina (`client/public/icons/`, generado). Sustituye al emblema sobre negro de la etapa Persona
