# Calidad funcional y alcance

## Ejecución de cierre

| Comprobación | Alcance | Resultado |
| --- | --- | --- |
| Backend baseline | .NET SDK 10.0.404, configuración Release, 8 proyectos | Compilación aprobada |
| Dominio en candidata | xUnit, 24 pruebas | 24 aprobadas |
| Aplicación en candidata | xUnit, 136 pruebas | 136 aprobadas |
| Frontend baseline POS | TypeScript, Vite y Vitest | Compilación aprobada; 32 pruebas aprobadas |
| Frontend WEB | TypeScript, Vitest y compilación de candidata con Node 24 | Typecheck y compilación aprobados; 25 pruebas aprobadas |
| Infraestructura | Suite completa con PostgreSQL/PgBouncer desechables | 143 de 144 aprobadas; 1 fallo reproducido en el baseline |
| WebApi | Suite completa con PostgreSQL/PgBouncer desechables | 165 de 188 aprobadas; los 23 fallos se reprodujeron en el baseline |
| DAG SDD | Gate oficial del repositorio | 85 nodos, 107 aristas, 0 ciclos |

## Alcance funcional

La comprobación en el laboratorio funcional de loopback usó aplicación y PostgreSQL reales. Acreditó inicio y cierre de sesión del administrador, RBAC negativo de tres roles, ventas POS a consumidor final y compradores con documento, factura interna con RUC, consulta repetida de comprobantes sin duplicar ventas, compras simuladas con tarjeta y Yape, entrega a domicilio, retiro HU-06, seguimiento, inventario y conciliación. La instancia probada carecía de etiqueta de SHA. La exposición en Azure requiere validación externa propia.

PostgreSQL registró once lotes previos de importación con 1 000 productos creados y cero rechazos. El BFF del Copiloto devolvió su estado al administrador; las pruebas de aplicación cubren el fallback sin ejecutar una consulta externa durante este cierre.

Los pagos son de demostración y los comprobantes internos carecen de validez tributaria. La pasarela real queda deshabilitada en el perfil académico.
