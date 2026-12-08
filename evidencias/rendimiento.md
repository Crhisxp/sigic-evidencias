# Rendimiento histórico de SIGIC

## Fuentes y alcance

Las series agregadas se extrajeron de los resúmenes originales de k6 y de los consolidados versionados de las rondas 1 y 2. Cada valor del selector procede de una lista explícita de métricas permitidas. Los archivos originales y el material de autenticación quedan en el archivo histórico privado.

| Medición | Fecha | Entorno registrado | Versión evaluada |
| --- | --- | --- | --- |
| Ronda 1 | 4 dic. 2026 | Azure Chile Central, D4s v4, PostgreSQL 16.16, PgBouncer 1.22.1, k6 1.8.3 | ASP.NET Core 8.0.34, Next.js 14.2.18 |
| Ronda 2 | 4 dic. 2026 | La misma clase de VM, pools POS 50/Web 30 y tránsito Caddy–Kestrel h2c, k6 1.8.3 | Base archivada `ac53edb6c0bcff4be6d10b02d55d06aef9670c74faa98abffdd21f57b227808e` y deltas de Ronda 2, ASP.NET Core 8.0.34, Next.js 14.2.18 |
| SAN-05 | 7 dic. 2026 UTC | D4s v4, PgBouncer 1.26.1, TLS al backend, cajeros por carril, k6 2.4.0 | `fed084e5e6f7d97d2fa41089fa73e6adead5d327`, ASP.NET Core 10.0.15, Next.js 16.5.0 |

El manifiesto de Ronda 2 registra una base de artefacto. El SHA Git efectivo de Ronda 1 no está acreditado por los resúmenes. Ninguna ronda acredita rendimiento de `040fc89` o de una candidata posterior.

## Comparación

| Perfil | Ronda 1 | Ronda 2 | SAN-05 |
| --- | --- | --- | --- |
| Nominal, p95 POS etiquetado | 175,08 ms, FAIL | 134,45 ms, PASS | 170,42 ms, FAIL |
| Nominal, p95 catálogo HTTP 200 (R1/R2) | 438,42 ms | 95,48 ms | 110,48 ms para la serie etiquetada completa |
| Escala 2 000, POS p95 etiquetado | 2 145,73 ms, FAIL | 760,60 ms, FAIL | 753,66 ms, FAIL |
| Escala 2 000, HTTP 5xx | 5 465 | 0 | 0 |
| Escala 2 000, transporte sin respuesta | 59 368 | 58 685 | 4 215 |

El R1 de escala 2 000 también registra 64 833 fallos técnicos agregados, que incluyen 5 465 respuestas HTTP 5xx. Para transporte se usan los estados 0 de R1/R2 y el contador de fallos técnicos SAN-05, donde no se observaron 5xx. SAN-05 nominal registró 17 respuestas inesperadas atribuidas al flujo de reserva por el umbral de k6. La serie agregada SAN-05 no desglosa todos los códigos 429 por separado.

El filtro de catálogo cambia el resultado de Ronda 1. El resumen nominal de todas las solicitudes etiquetadas da aproximadamente 92,75 ms y la serie de respuestas exitosas da 438,42 ms. Los selectores muestran el percentil de la serie etiquetada y las comparativas nominales usan bases equivalentes de respuestas exitosas R1/R2.

- En nominal, Ronda 2 registra 5 502 ventas POS, 18 201 reservas y 54 452 consultas de catálogo HTTP 200, cerca de 180,50 consultas exitosas/s.
- En carrera, Ronda 1 registra cinco reservas; Ronda 2, dos ventas y tres reservas; SAN-05, tres ventas y dos reservas. Las tres registran 95 conflictos de stock HTTP 409 y cero sobreventas en la prueba.
- En SAN-05 la conciliación final registra 4 005 filas de stock, cero saldos negativos, 13 589 ventas POS y movimientos Kardex equivalentes, 81 276 reservas con TTL correcto y cero deadlocks observados.
- El estado del perfil procede del código original de k6. El valor booleano de cada umbral se interpreta como indicador de fallo conforme al formato de los resúmenes. VUs, solicitudes y tasa de solicitudes son unidades distintas y las operaciones confirmadas se contabilizan por separado.

Ronda 2 redujo viajes SQL mediante operaciones en lote `unnest`, ajustó el pool de conexiones y la admisión. Los escalones de estrés conservaron rechazos y fallos de transporte. Un escalón de 2 000 VUs ejecutado con estado FAIL carece de acreditación de capacidad a esa carga.
