# Andén WMS

Control de recibo, acondicionamiento, inventario y devoluciones por lote para un centro de distribución. La vista principal separa las piezas disponibles de las que esperan inspección o dictamen.

![Panel de inventario de Andén WMS](panel.png)

## Inicio

Descarga el proyecto y abre **index.html** en Chrome o Edge. Funciona sin conexión y sin instalar dependencias. También puedes ejecutar `python -m http.server 8080 --bind 127.0.0.1` y abrir http://127.0.0.1:8080.

## Operación del turno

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
- **src/ui.js** administra formularios, indicadores, impresión y exportación.
- **src/layout.html** define la interfaz adaptable.
- **tests/operations.test.js** verifica los controles y la conservación de saldos.

Con Node.js 20+ ejecuta `node --test`. Después de modificar las fuentes, genera nuevamente el archivo autónomo con `python build.py` desde la raíz del proyecto.
