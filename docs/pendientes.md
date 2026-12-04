# Estado final · Grupo 3 (03-dic-2026)

Todo lo que pide la plantilla oficial (`ESTRUCTURA_DEL_PROYECTO_PERCEPCION_COMPUTACIONAL.docx`) está hecho.
El informe final está en `docs/informe/` (Word y PDF). Decisiones del equipo: ver `CLAUDE.md`.

| Sección | Qué | Dónde está la evidencia |
|---|---|---|
| 4 a 6 | Corrida final del 16-nov (Colab, GPU T4) | `notebooks/Grupo3_limones_drive_Colab_ejecutado_16nov.ipynb` |
| 5.5 | Perfil del entrenamiento (carga de lotes vs cómputo) | `resultados_perfil/` |
| 7 | Pipeline de Spark en Docker (PC, 16-nov) | `resultados_spark/` |
| 8.1 | Servicio: tamaños de imágenes, `curl`, latencia en el contenedor, capturas de la web | `resultados_servicio/`, `pruebas/capturas/web_*.png` |
| 8.2 y 8.3 | MLflow: comparación de corridas y modelo registrado (`candidato`) | `resultados_mlflow/`, `pruebas/capturas/mlflow_*.png` |
| 8.4 y 11.1 | Reproducibilidad | `README.md`, `requirements.txt`, `data/README.md` |
| 9.2 | Huella computacional (≈ 12.0 g de CO2) | `src/huella.py`, `docs/resultados_para_informe.md` |
| 11.3 | Demostración | En vivo en la exposición (no hay video) |

## Opcional

- Repetir el perfil 5.5 en Colab con GPU T4 y todas las fotos: `notebooks/Perfil_entrenamiento_Colab.ipynb`
  (Entorno de ejecución > Cambiar tipo > GPU T4 > Ejecutar todas) y guardar su salida en `resultados_perfil/`.

## Checklist para la exposición (laptop)

1. Con internet, antes de la exposición: `git clone https://github.com/ByArk3/percepcion-limones.git` (o `git pull`)
   y `docker compose up -d --build`. No hace falta nada más: el modelo se baja solo de la Release y se verifica su SHA-256.
2. En la pestaña Lotes de Spark, pulsar "Cargar resultados de Spark" (carga el lote real del 16-nov, 236 fotos).
3. Abrir http://localhost:7000 (página web) y http://localhost:8000/docs (API).
4. Llevar fotos nuevas de limón sutil de las tres clases y un `.zip` chico para `/predict_lote`.
5. Opcional: `python pruebas/medir_latencia.py ...` en la laptop (ver `servicio/README.md`) y anotar el procesador.
6. Tener abiertas las capturas de `pruebas/capturas/` por si algo falla.
7. Ensayar sin internet: lo único externo es la fuente de Google de la página (sin ella se ve con otra letra).
