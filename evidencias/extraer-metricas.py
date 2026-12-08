#!/usr/bin/env python3
"""Exporta solo métricas numéricas de los resúmenes históricos de k6."""
import argparse
import json
from pathlib import Path


def exportar(ruta, consolidado):
    perfiles = []
    for estado in sorted(ruta.glob("*-estado.txt")):
        nombre = estado.name.removesuffix("-estado.txt")
        original = ruta / (nombre + ".json")
        if (nombre.startswith("previa") and nombre != "previa-smoke") or not original.is_file():
            continue
        metricas = json.loads(original.read_text())["metrics"]
        referencia = consolidado.get(nombre, {})
        raw_exit = int(estado.read_text().strip())
        assert raw_exit in {0, 99}, f"Salida inesperada en {nombre}"

        def valor(metrica, campo):
            valor_medido = metricas.get(metrica, {}).get(campo)
            return valor_medido if type(valor_medido) in (int, float) else None

        def latencia(operacion):
            clave = "http_req_duration{name:" + operacion + "}"
            return {etiqueta: valor(clave, campo) for etiqueta, campo in
                    (("p50", "med"), ("p95", "p(95)"), ("p99", "p(99)"))}

        status = referencia.get("status_por_operacion", {})
        codigos_429 = sum(value for key, value in status.items() if key.endswith(":429"))
        sin_respuesta = sum(value for key, value in status.items() if key.endswith(":0"))
        ventas = referencia.get("pos_201", valor("ventas_confirmadas", "count"))
        if nombre == "carrera" and not referencia:
            # SAN-05 omitió el contador de ventas en este perfil. El acta de carrera
            # confirma tres HTTP 201 de POS y dos de reserva por cinco unidades.
            ventas = 3
        if nombre == "carrera" and referencia:
            ventas = status.get("venta_pos:201", 0)
        perfiles.append({
            "perfil": nombre, "salida": raw_exit,
            "vu": valor("vus_max", "max"), "solicitudes": valor("http_reqs", "count"),
            "rps": valor("http_reqs", "rate"),
            "ventas": ventas, "reservas": status.get("reserva:201", valor("reservas_confirmadas", "count")),
            "catalogo200": status.get("catalogo:200", valor("catalogo_http_200", "count")),
            "http429": codigos_429 if referencia else None,
            "http5xx": valor("errores_http_5xx", "count"),
            "transporte": sin_respuesta if referencia else valor("fallos_tecnicos", "passes"),
            "inesperadas": valor("respuestas_inesperadas", "passes"),
            "conflictos": valor("rechazos_stock", "passes"),
            "pos": latencia("venta_pos"), "catalogo": latencia("catalogo"),
            "posExitosoP95": referencia.get("p95_respuestas_exitosas_ms", {}).get("venta_pos"),
            "catalogo200P95": referencia.get("catalogo_200_p95_ms"),
            "umbrales": [
                {"metrica": clave, "regla": regla, "cumple": not fallido}
                for clave, medida in sorted(metricas.items())
                for regla, fallido in medida.get("thresholds", {}).items()
                if type(fallido) is bool
            ],
        })
    orden = ["previa-smoke", "basal", "nominal", "concurrencia", "carrera", "catalogo",
             "escala-50", "escala-220", "escala-500", "escala-1000", "escala-2000"]
    return sorted(perfiles, key=lambda escenario: orden.index(escenario["perfil"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for nombre in ("ronda1", "ronda2", "san05", "consolidados", "destino"):
        parser.add_argument(nombre, type=Path)
    args = parser.parse_args()
    rondas = []
    for ruta, consolidado in (
        (args.ronda1, args.consolidados / "resumen-escenarios.json"),
        (args.ronda2, args.consolidados / "ronda2/resumen-escenarios.json"),
        (args.san05, None),
    ):
        referencia = json.loads(consolidado.read_text()) if consolidado else {}
        rondas.append(exportar(ruta, referencia))
    assert tuple(map(len, rondas)) == (10, 10, 11), "Faltan escenarios originales"
    assert rondas[1][1]["catalogo200"] == 54452
    assert tuple(ronda[-1]["salida"] for ronda in rondas) == (99, 99, 99)
    assert all(next(p for p in ronda if p["perfil"] == "carrera")["conflictos"] == 95 for ronda in rondas)
    args.destino.mkdir(parents=True, exist_ok=True)
    for nombre, ronda in zip(("ronda-1", "ronda-2", "san-05"), rondas):
        (args.destino / (nombre + ".json")).write_text(json.dumps(ronda, ensure_ascii=False, indent=2) + "\n")
    script = args.destino.parent / "assets" / "series.js"
    script.write_text("const series = " + json.dumps(rondas, ensure_ascii=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
