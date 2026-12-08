# Vistas de arquitectura SIGIC Ferretería v2.2

## C4 · contexto

```mermaid
flowchart LR
    C["Cliente web"] --> S["SIGIC Ferretería"]
    P["Cajero de mostrador"] --> S
    A["Almacén y despacho"] --> S
    T["Tesorería y gerencia"] --> S
    S --> M["Adaptador de pagos · modo simulado académico"]
    S --> G["Gemini opcional · resumen determinista disponible"]
```

## C4 · contenedores

El [diagrama histórico original](../assets/graficos/arquitectura_c4_contenedores.png) corresponde a SAN-05. La candidata académica planea reutilizar una sola aplicación WEB para la tienda y Gestión. POS conserva su SPA y sus rutas de API. Los cuatro nombres DNS públicos se enrutan con Caddy. Gestión entra por `/admin/analitica` y aplica sesión de personal y roles internos. El proxy entrega HTTPS público por ACME y exige certificado de cliente en los tres hosts operativos. El portal de evidencias es estático e independiente de la VM.

## C4 · componentes de venta y reserva

```mermaid
flowchart LR
    UI["WEB o POS"] --> EDGE["Caddy"]
    EDGE --> API["Controlador WebApi"]
    API --> APP["Caso de uso · Venta POS / Reserva WEB"]
    APP --> D["Dominio · Stock disponible"]
    APP --> I["Puerto de inventario"]
    D --> APP
    I --> P["Adaptador PostgreSQL"]
    P --> B["PgBouncer · alias POS y WEB"]
    B --> DB["PostgreSQL 16"]
```

Clean Architecture separa Domain, Application, Infrastructure y WebApi. Los casos de uso ordenan identificadores antes de adquirir bloqueos y validan stock físico menos comprometido. El dominio de caja conserva el arqueo ciego y PostgreSQL protege sus registros contra modificación posterior. El despliegue traslada datos sintéticos a un proyecto Compose académico independiente.
