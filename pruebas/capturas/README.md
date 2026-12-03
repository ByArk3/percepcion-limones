# Capturas

| Archivo | Sección | Qué muestra |
|---|---|---|
| `mlflow_comparacion_grafico.png` | 8.2 | Comparación de las 5 corridas (`limon_madurez`): gráfico de coordenadas paralelas con `seed`, `variante`, `test_f1_macro` y `test_recall_maduro` |
| `mlflow_comparacion_metricas.png` | 8.2 | Tabla de métricas de las 5 corridas (`test_exactitud`, `test_f1_macro`, `test_fp_maduro`, ...) y sus tags (integrante, commit, entorno) |
| `web_analizar_foto.png` | 8.1 | Página web: resultado de una foto pintona (p_A26_623 → Pintón 95.3 %), métricas del modelo y SHA-256 |
| `web_historial.png` | 8.1 / 11.5 | Pestaña Historial: predicciones guardadas en PostgreSQL con MD5, clase, probabilidades, latencia y SHA-256 |
| `mlflow_modelo_registrado.png` | 8.3 | Model Registry: `limon-madurez` versión 1, alias `candidato`, tags `criterio`, `latencia_p95_ms`, `metas_cumplidas` y `motivo` |

Origen: interfaz de MLflow 3.18.0 abierta sobre una copia del `mlflow.db` de la corrida final (Colab, 16-nov-2026),
con el registro hecho por `src/registrar_modelo.py` con los mismos argumentos que en la PC
(`--commit 44b7ddf --latencia resultados_servicio/sin_fsync/latencia_resumen.txt`). Las capturas se tomaron el
30-nov-2026 en la sesión de Claude Code; por eso las horas se ven en UTC y no en hora de Perú. Los datos son los mismos
que en la PC (ver `resultados_mlflow/resumen_mlflow.md` y `resultados_mlflow/registro_modelo.txt`).

Las dos capturas de la página web se tomaron el 28-nov-2026 con el mismo código del servicio (backend con uvicorn y PostgreSQL 16, sin Docker) en un servidor en la nube; la página es la misma que sirve el contenedor `frontend`.
