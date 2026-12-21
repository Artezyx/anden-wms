# Andén WMS

Control de recibo, acondicionamiento, inventario y devoluciones por lote para un centro de distribución. La vista principal separa las piezas disponibles de las que esperan inspección o dictamen.

En **Jefatura** puedes distribuir el trabajo, revisar la capacidad por área y preparar el informe del turno. La pestaña **Almacén** conserva los saldos y movimientos por lote.

![Control de turno y proyección de capacidad](jefatura.png)

## Inicio

Descarga el proyecto y abre **index.html** en Chrome o Edge. Funciona sin conexión y sin instalar dependencias. También puedes ejecutar `python -m http.server 8080 --bind 127.0.0.1` y abrir http://127.0.0.1:8080.

## Jefatura de operaciones

Entra en **Jefatura** y selecciona la fecha y el turno. En la primera apertura se carga el turno matutino del día. Los demás periodos comienzan vacíos. El turno nocturno corresponde a la fecha en que inicia.

1. **Planear.** En *Editar plan*, captura la meta y el ritmo previsto en piezas por hora-persona. Al inicio puedes copiar los saldos actuales de recibo, mesa y cuarentena. Define despacho según los pedidos comprometidos. Copiar de nuevo sustituye las tres primeras metas al guardar.
2. **Asignar.** Registra una clave por colaborador y turno, un área, la meta individual, las horas previstas y la tarifa. Un permiso o una falta deja su carga pendiente de reasignación.
3. **Revisar el avance.** Actualiza horas y piezas acumuladas en *Editar*. Si cambias el área, todo el avance de esa persona se reclasifica. La versión actual admite una sola área por persona y turno.
4. **Informar.** Agrega los demás gastos y acuerdos en *Editar plan*. Exporta el CSV o elige *Imprimir / PDF* para compartir el corte. El CSV incluye tarifas individuales. Usa alias y limita el acceso al informe.

### Cómo interpretar una alerta

En el turno inicial, recibo tiene una meta de 680 piezas. Con una falta, solo quedan asignadas 340. El colaborador presente procesó 210 y le quedan tres horas. A 60 piezas por hora podría terminar con 390. La diferencia contra la meta es de **290 piezas**.

Para evaluar una cobertura, agrega una persona en recibo con clave OP-07, meta de 340 piezas, cinco horas previstas y cero horas trabajadas. La proyección sube a 690 y el déficit baja a cero. La proyección supone que el ritmo y las horas disponibles se mantienen.

| Indicador | Cálculo |
| --- | --- |
| Ausentismo | Faltas entre todas las personas programadas, incluidos permisos en el denominador. |
| Productividad | Operaciones procesadas entre horas trabajadas por persona. |
| Cumplimiento global | Suma del avance limitado a la meta de cada área entre la suma de metas. |
| Capacidad proyectada | Producción acumulada más horas restantes del personal presente por ritmo del área, redondeado hacia abajo. |
| Déficit | Suma de piezas faltantes por área al cierre proyectado. |
| Costo por operación | Horas registradas por tarifa individual más otros gastos, dividido entre las operaciones procesadas. |

Una pieza puede pasar por varias áreas y contar como una operación en cada una. Un guion indica que falta una base de cálculo. Los costos son operativos y no calculan nómina. La captura de productividad es manual y se mantiene separada de la bitácora del almacén. Restaurar el inventario conserva los turnos.

## Almacén

![Panel de inventario de Andén WMS](panel.png)

El catálogo inicial contiene seis productos y 1,554 piezas físicas. De ellas, 632 están disponibles, 680 en recibo, 224 en acondicionamiento y 18 en cuarentena.

| Caso | Procedimiento | Resultado esperado |
| --- | --- | --- |
| Faltante en recibo | Busca OC-5102 en Recibos | Se registraron 296 de 300 piezas y quedó asentado el motivo. |
| Liberación parcial | En Movimiento, selecciona Liberar y el lote LT-822. Indica 20 piezas, documento QC-402, responsable y referencia de ficha. Completa los tres controles. | El saldo en mesa baja de 64 a 44 y el disponible sube de 72 a 92. |
| Devolución de cliente | Registra 5 piezas de LT-821 con el folio de salida SAL-401, responsable y motivo. | El lote pasa de 12 a 17 piezas en cuarentena. El disponible permanece en 240. |
| Dictamen | Reacondiciona 5 piezas de LT-821 y registra el dictamen. | Las piezas regresan a mesa y requieren otra inspección antes de la salida. |
| Cierre | Filtra la bitácora por LT-821 y exporta el CSV. | El archivo contiene los movimientos visibles con documento, hora local y responsable. |

Cada combinación de SKU y lote admite un recibo. La etiqueta imprimible identifica producto, lote y ubicación interna. La liberación registra la revisión manual de empaque, etiqueta y ficha aplicable. La determinación de las NOM y su cumplimiento corresponden al responsable de calidad.

## Control de saldos

Cada traslado descuenta piezas del origen y suma la misma cantidad al destino. Se mantiene la igualdad entre lo recibido y la suma de existencia física, despachos netos de devoluciones y bajas. La devolución exige saldo despachado del mismo lote y folio.

La aplicación guarda la información en localStorage por navegador y origen. Está diseñada para un solo operador a la vez. El responsable se captura manualmente. No incluye autenticación, sincronización con ERP ni respaldo central. Exporta los movimientos antes de restaurar los datos iniciales o borrar el almacenamiento del navegador.

## Desarrollo

- **src/operations.js** contiene el catálogo, las reglas de traslado y la carga inicial.
- **src/planning.js** calcula capacidad, costos, asistencia y cumplimiento.
- **src/management.js** gestiona turnos, personal e informes.
- **tests/planning.test.js** verifica los indicadores y los límites de captura.
- **src/ui.js** administra formularios, indicadores, impresión y exportación.
- **src/layout.html** define la interfaz adaptable.
- **tests/operations.test.js** verifica los controles y la conservación de saldos.

Con Node.js 20+ ejecuta `node --test`. Después de modificar las fuentes, genera nuevamente el archivo autónomo con `python build.py` desde la raíz del proyecto.
